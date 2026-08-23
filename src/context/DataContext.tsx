import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { Debt, Expense, DataContextType } from "../types";

const DataContext = createContext<DataContextType | null>(null);

const SCRIPT_URL = process.env.REACT_APP_SCRIPT_URL ?? "";

// ── Helpers ───────────────────────────────────────────────────────────────

async function gsCall<T>(params: Record<string, string>): Promise<T> {
  if (!SCRIPT_URL) throw new Error("REACT_APP_SCRIPT_URL chưa được cấu hình");
  const url = `${SCRIPT_URL}?${new URLSearchParams(params)}`;
  const res = await fetch(url, { redirect: "follow" });
  const text = await res.text();
  if (text.trim().startsWith("<"))
    throw new Error("Apps Script trả về HTML — kiểm tra lại deployment");
  const data = JSON.parse(text);
  if (data && (data as { error?: string }).error)
    throw new Error((data as { error: string }).error);
  return data as T;
}

const gsFetch = <T,>(resource: string) => gsCall<T>({ resource });

const gsPost = <T,>(action: string, resource: string, payload: object) =>
  gsCall<T>({ action, resource, payload: JSON.stringify(payload) });

// ── Validators: drop malformed rows from sheet ────────────────────────────

function isValidDebt(d: unknown): d is Debt {
  const x = d as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    x.id.startsWith("d") &&
    typeof x.userId === "string" &&
    typeof x.category === "string" &&
    typeof x.debtName === "string" &&
    typeof x.amount === "number"
  );
}

function isValidExpense(e: unknown): e is Expense {
  const x = e as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    x.id.startsWith("e") &&
    typeof x.userId === "string" &&
    typeof x.category === "string" &&
    typeof x.expenseName === "string" &&
    typeof x.amount === "number"
  );
}

// ── Provider ─────────────────────────────────────────────────────────────

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Load / Reload ──────────────────────────────────────────────────────────
  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    return Promise.all([
      gsFetch<unknown[]>("debts"),
      gsFetch<unknown[]>("expenses"),
    ])
      .then(([rawDebts, rawExpenses]) => {
        const validDebts = Array.isArray(rawDebts)
          ? rawDebts.filter(isValidDebt).map((d) => ({
              ...d,
              transferred: d.transferred === true,
            }))
          : [];
        const validExpenses = Array.isArray(rawExpenses)
          ? rawExpenses.filter(isValidExpense).map((e) => ({
              ...e,
              transferred: e.transferred === true,
            }))
          : [];
        if (
          Array.isArray(rawDebts) &&
          rawDebts.length > 0 &&
          validDebts.length === 0
        ) {
          setError(
            "Sheet 'debts' có dữ liệu lộn xộn — kiểm tra headers theo SETUP.md rồi deploy lại Apps Script.",
          );
        }
        setDebts(validDebts);
        setExpenses(validExpenses);
      })
      .catch((err: Error) => {
        console.error("[DataContext] Load error:", err.message);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── DEBTS ─────────────────────────────────────────────────────────────────
  const getDebtsByUser = useCallback(
    (uid: string) => debts.filter((d) => d.userId === uid),
    [debts],
  );
  const getAllDebts = useCallback(() => debts, [debts]);

  const addDebt = useCallback(async (data: Omit<Debt, "id" | "createdAt">) => {
    const created = await gsPost<Debt>("create", "debts", data);
    // Normalize: ensure userId is always string
    const normalized: Debt = {
      ...created,
      userId: String(created.userId),
      amount: Number(created.amount) || 0,
      transferred: created.transferred === true,
    };
    setDebts((prev) => [...prev, normalized]);
  }, []);

  const updateDebt = useCallback(async (id: string, updates: Partial<Debt>) => {
    // Optimistic: update UI immediately
    setDebts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    );
    try {
      await gsPost<Debt>("update", "debts", { id, updates });
      // Only apply the exact fields we sent — don't let server response
      // override critical fields (userId, id) with wrong types
      setDebts((prev) =>
        prev.map((d) => (d.id === id ? { ...d, ...updates } : d)),
      );
    } catch (e) {
      console.error("updateDebt error:", e);
    }
  }, []);

  const deleteDebt = useCallback(async (id: string) => {
    try {
      await gsPost("delete", "debts", { id });
      setDebts((prev) => prev.filter((d) => d.id !== id));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("Not found")) {
        // Row already gone — sync state with server
        setDebts((prev) => prev.filter((d) => d.id !== id));
      } else {
        throw e;
      }
    }
  }, []);

  const clearDebtsByUser = useCallback(async (userId: string) => {
    await gsPost("clearByUser", "debts", { userId });
    setDebts((prev) => prev.filter((d) => d.userId !== userId));
  }, []);

  const markAllDebtsTransferredByUser = useCallback(
    async (userId: string, transferred: boolean) => {
      const targets = debts.filter((d) => d.userId === userId);
      // Optimistic update
      setDebts((prev) =>
        prev.map((d) => (d.userId === userId ? { ...d, transferred } : d)),
      );
      try {
        await Promise.all(
          targets.map((d) =>
            gsPost("update", "debts", { id: d.id, updates: { transferred } }),
          ),
        );
      } catch (e) {
        console.error("markAllDebtsTransferredByUser error:", e);
      }
    },
    [debts],
  );

  // ── EXPENSES ──────────────────────────────────────────────────────────────
  const getExpensesByUser = useCallback(
    (uid: string) => expenses.filter((e) => e.userId === uid),
    [expenses],
  );
  const getAllExpenses = useCallback(() => expenses, [expenses]);

  const addExpense = useCallback(
    async (data: Omit<Expense, "id" | "createdAt" | "paidAt">) => {
      const created = await gsPost<Expense>("create", "expenses", data);
      const normalized: Expense = {
        ...created,
        userId: String(created.userId),
        amount: Number(created.amount) || 0,
        transferred: created.transferred === true,
      };
      setExpenses((prev) => [...prev, normalized]);
    },
    [],
  );

  const updateExpense = useCallback(
    async (id: string, updates: Partial<Expense>) => {
      // Optimistic update
      setExpenses((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      );
      try {
        await gsPost<Expense>("update", "expenses", { id, updates });
        // Only re-apply our exact updates — don't merge server response
        // which may have wrong types (userId as number, dates as ISO)
        setExpenses((prev) =>
          prev.map((e) => (e.id === id ? { ...e, ...updates } : e)),
        );
      } catch (e) {
        console.error("updateExpense error:", e);
      }
    },
    [],
  );

  const deleteExpense = useCallback(async (id: string) => {
    try {
      await gsPost("delete", "expenses", { id });
      setExpenses((prev) => prev.filter((e) => e.id !== id));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("Not found")) {
        setExpenses((prev) => prev.filter((e) => e.id !== id));
      } else {
        throw e;
      }
    }
  }, []);

  const clearExpensesByUser = useCallback(async (userId: string) => {
    await gsPost("clearByUser", "expenses", { userId });
    setExpenses((prev) => prev.filter((e) => e.userId !== userId));
  }, []);

  const markAllExpensesTransferredByUser = useCallback(
    async (userId: string, transferred: boolean) => {
      const targets = expenses.filter((e) => e.userId === userId);
      // Optimistic update
      setExpenses((prev) =>
        prev.map((e) => (e.userId === userId ? { ...e, transferred } : e)),
      );
      try {
        await Promise.all(
          targets.map((e) =>
            gsPost("update", "expenses", {
              id: e.id,
              updates: { transferred },
            }),
          ),
        );
      } catch (err) {
        console.error("markAllExpensesTransferredByUser error:", err);
      }
    },
    [expenses],
  );

  // ── Error banner ──────────────────────────────────────────────────────────
  if (error) {
    return (
      <DataContext.Provider
        value={{
          debts,
          expenses,
          loading: false,
          reload: loadData,
          getDebtsByUser,
          getAllDebts,
          addDebt,
          updateDebt,
          deleteDebt,
          clearDebtsByUser,
          markAllDebtsTransferredByUser,
          getExpensesByUser,
          getAllExpenses,
          addExpense,
          updateExpense,
          deleteExpense,
          clearExpensesByUser,
          markAllExpensesTransferredByUser,
        }}
      >
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 9998,
            background: "#fef2f2",
            borderBottom: "2px solid #ef4444",
            padding: "12px 20px",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span style={{ fontSize: "1.2rem" }}>⚠️</span>
          <div style={{ flex: 1 }}>
            <strong style={{ color: "#991b1b", fontSize: ".9rem" }}>
              Không thể tải dữ liệu từ Google Sheets
            </strong>
            <p
              style={{
                color: "#b91c1c",
                fontSize: ".82rem",
                margin: "4px 0 0",
              }}
            >
              {error}
            </p>
          </div>
          <button
            onClick={() => loadData()}
            style={{
              background: "#ef4444",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "7px 14px",
              cursor: "pointer",
              fontSize: ".82rem",
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            🔄 Tải lại
          </button>
          <button
            onClick={() => setError(null)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#b91c1c",
              fontSize: "1.3rem",
              padding: "0 4px",
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>
        {children}
      </DataContext.Provider>
    );
  }

  return (
    <DataContext.Provider
      value={{
        debts,
        expenses,
        loading,
        reload: loadData,
        getDebtsByUser,
        getAllDebts,
        addDebt,
        updateDebt,
        deleteDebt,
        clearDebtsByUser,
        markAllDebtsTransferredByUser,
        getExpensesByUser,
        getAllExpenses,
        addExpense,
        updateExpense,
        deleteExpense,
        clearExpensesByUser,
        markAllExpensesTransferredByUser,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = (): DataContextType => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be inside DataProvider");
  return ctx;
};
