import React, { useEffect, useMemo, useState } from "react";
import { FixedExpense, Liability } from "../types";
import { useToast } from "../context/ToastContext";
import { useData } from "../context/DataContext";
import { computeReceivables } from "../utils/receivables";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import seedLiabilities from "../data/liabilities.json";
import seedFixed from "../data/fixed-expenses.json";
import { applySeeds } from "../utils/seed";
import { readAssets } from "../utils/assetStore";
import { PRICES_EVENT } from "../utils/priceSync";
import "./DebtManagement.css";
import "./AssetManagement.css";
import "./LiabilityManagement.css";

const LIABILITIES_KEY = "debtapp_liabilities";
const FIXED_KEY = "debtapp_fixed_expenses";
const FIXED_CATEGORIES = [
  "Nhà ở",
  "Điện / Nước",
  "Internet / Điện thoại",
  "Bảo hiểm",
  "Dịch vụ đăng ký",
  "Đi lại",
  "Ăn uống",
  "Gia đình",
  "Khác",
];

const fmt = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

// Nạp seed từ src/data/*.json (xem utils/seed.ts)
const loadLiabilities = () =>
  applySeeds(
    load<Liability[]>(LIABILITIES_KEY, []),
    seedLiabilities as Liability[],
    "debtapp_liabilities_seed_revs",
    "debtapp_liabilities_seeded_ids",
  );
const loadFixed = () =>
  applySeeds(
    load<FixedExpense[]>(FIXED_KEY, []),
    seedFixed as FixedExpense[],
    "debtapp_fixed_seed_revs",
  );

type Dueable = { dueDay: number; periodMonths?: number; nextDueDate?: string };

const startOfToday = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
};
const clampDay = (y: number, m: number, d: number) =>
  new Date(y, m, Math.min(d, new Date(y, m + 1, 0).getDate()));

/** Ngày đến hạn kế tiếp (null nếu không cố định) */
function nextDue(item: Dueable): Date | null {
  const today = startOfToday();
  if (item.nextDueDate) {
    const [y, m, d] = item.nextDueDate.split("-").map(Number);
    const step = item.periodMonths || 1;
    let due = clampDay(y, m - 1, d);
    for (let k = step; due < today; k += step) due = clampDay(y, m - 1 + k, d);
    return due;
  }
  if (!item.dueDay) return null;
  let due = clampDay(today.getFullYear(), today.getMonth(), item.dueDay);
  if (due < today) due = clampDay(today.getFullYear(), today.getMonth() + 1, item.dueDay);
  return due;
}

const daysUntil = (item: Dueable): number | null => {
  const due = nextDue(item);
  return due ? Math.round((due.getTime() - startOfToday().getTime()) / 86400000) : null;
};

const DueBadge: React.FC<{ item: Dueable }> = ({ item }) => {
  const due = nextDue(item);
  const d = daysUntil(item);
  if (!due || d === null) return <span className="liab-due">Không cố định</span>;
  const period = item.periodMonths || 1;
  // Khoản đóng theo quý/năm thì nhắc sớm hơn
  const warnDays = period > 1 ? 30 : 5;
  return (
    <span className="liab-due">
      {item.nextDueDate ? due.toLocaleDateString("vi-VN") : `Ngày ${item.dueDay}`}
      {d <= warnDays && (
        <span className={`liab-badge${d <= 1 ? " urgent" : ""}`}>
          {d === 0 ? "Hôm nay" : `Còn ${d} ngày`}
        </span>
      )}
    </span>
  );
};

const byDue = (a: Dueable, b: Dueable) => (daysUntil(a) ?? 999) - (daysUntil(b) ?? 999);

const emptyLiab = {
  name: "",
  lender: "",
  remaining: "",
  monthlyPayment: "",
  interestRate: "",
  dueDay: "",
  note: "",
};
const emptyFixed = {
  name: "",
  category: FIXED_CATEGORIES[0],
  amount: "",
  dueDay: "",
  periodMonths: "1",
  nextDueDate: "",
  note: "",
};

const LiabilityManagement: React.FC = () => {
  const { showToast } = useToast();
  const [liabs, setLiabs] = useState<Liability[]>(loadLiabilities);
  const [fixed, setFixed] = useState<FixedExpense[]>(loadFixed);
  const sumAssets = () => readAssets().reduce((s, a) => s + a.value, 0);
  const [assetTotal, setAssetTotal] = useState(sumAssets);
  // Giá mới về (sau F5) → tính lại tài sản ròng
  useEffect(() => {
    const onPrices = () => setAssetTotal(sumAssets());
    window.addEventListener(PRICES_EVENT, onPrices);
    return () => window.removeEventListener(PRICES_EVENT, onPrices);
  }, []);

  const [editLiab, setEditLiab] = useState<Liability | "new" | null>(null);
  const [liabForm, setLiabForm] = useState(emptyLiab);
  const [editFixed, setEditFixed] = useState<FixedExpense | "new" | null>(null);
  const [fixedForm, setFixedForm] = useState(emptyFixed);
  const [deleting, setDeleting] = useState<
    { kind: "liab"; item: Liability } | { kind: "fixed"; item: FixedExpense } | null
  >(null);

  useEffect(() => {
    localStorage.setItem(LIABILITIES_KEY, JSON.stringify(liabs));
  }, [liabs]);
  useEffect(() => {
    localStorage.setItem(FIXED_KEY, JSON.stringify(fixed));
  }, [fixed]);

  const totals = useMemo(() => {
    const debt = liabs.reduce((s, l) => s + l.remaining, 0);
    const debtMonthly = liabs.reduce((s, l) => s + l.monthlyPayment, 0);
    const fixedMonthly = fixed.reduce((s, f) => s + f.amount, 0);
    return { debt, debtMonthly, fixedMonthly, monthly: debtMonthly + fixedMonthly };
  }, [liabs, fixed]);

  const sortedLiabs = useMemo(() => [...liabs].sort(byDue), [liabs]);
  const sortedFixed = useMemo(() => [...fixed].sort(byDue), [fixed]);

  // ── Nợ ──
  const openLiab = (l: Liability | "new") => {
    setEditLiab(l);
    setLiabForm(
      l === "new"
        ? emptyLiab
        : {
            name: l.name,
            lender: l.lender,
            remaining: String(l.remaining),
            monthlyPayment: String(l.monthlyPayment),
            interestRate: String(l.interestRate),
            dueDay: l.dueDay ? String(l.dueDay) : "",
            note: l.note,
          },
    );
  };

  const saveLiab = () => {
    const remaining = Number(liabForm.remaining);
    const monthlyPayment = Number(liabForm.monthlyPayment || 0);
    const interestRate = Number(liabForm.interestRate || 0);
    const dueDay = Number(liabForm.dueDay || 0);
    if (
      !liabForm.name.trim() ||
      liabForm.remaining === "" ||
      [remaining, monthlyPayment, interestRate].some((n) => isNaN(n) || n < 0) ||
      !Number.isInteger(dueDay) ||
      dueDay < 0 ||
      dueDay > 31
    ) {
      showToast("Điền tên, dư nợ và số hợp lệ (ngày đến hạn 1–31)", "error");
      return;
    }
    const data = {
      name: liabForm.name.trim(),
      lender: liabForm.lender.trim(),
      remaining,
      monthlyPayment,
      interestRate,
      dueDay,
      note: liabForm.note.trim(),
    };
    if (editLiab === "new") setLiabs((p) => [...p, { id: `l${Date.now()}`, ...data }]);
    else if (editLiab) setLiabs((p) => p.map((l) => (l.id === editLiab.id ? { ...l, ...data } : l)));
    setEditLiab(null);
    showToast("Đã lưu khoản nợ");
  };

  // ── Chi cố định ──
  const openFixed = (f: FixedExpense | "new") => {
    setEditFixed(f);
    setFixedForm(
      f === "new"
        ? emptyFixed
        : {
            name: f.name,
            category: f.category,
            amount: String(f.amount),
            dueDay: f.dueDay ? String(f.dueDay) : "",
            periodMonths: String(f.periodMonths || 1),
            nextDueDate: f.nextDueDate ?? "",
            note: f.note,
          },
    );
  };

  const saveFixed = () => {
    const amount = Number(fixedForm.amount);
    const dueDay = Number(fixedForm.dueDay || 0);
    if (
      !fixedForm.name.trim() ||
      fixedForm.amount === "" ||
      isNaN(amount) ||
      amount < 0 ||
      !Number.isInteger(dueDay) ||
      dueDay < 0 ||
      dueDay > 31
    ) {
      showToast("Điền tên, số tiền hợp lệ (ngày đến hạn 1–31)", "error");
      return;
    }
    const periodMonths = Number(fixedForm.periodMonths) || 1;
    if (periodMonths > 1 && !fixedForm.nextDueDate) {
      showToast("Chọn hạn đóng kế tiếp cho khoản đóng nhiều tháng/lần", "error");
      return;
    }
    const data = {
      name: fixedForm.name.trim(),
      category: fixedForm.category,
      amount,
      dueDay: periodMonths > 1 ? 0 : dueDay,
      periodMonths,
      nextDueDate: periodMonths > 1 ? fixedForm.nextDueDate : undefined,
      note: fixedForm.note.trim(),
    };
    if (editFixed === "new") setFixed((p) => [...p, { id: `f${Date.now()}`, ...data }]);
    else if (editFixed) setFixed((p) => p.map((f) => (f.id === editFixed.id ? { ...f, ...data } : f)));
    setEditFixed(null);
    showToast("Đã lưu khoản chi cố định");
  };

  const { debts, expenses } = useData();
  const receivableTotal = useMemo(
    () => computeReceivables(debts, expenses).reduce((s, r) => s + r.remaining, 0),
    [debts, expenses],
  );
  const netWorth = assetTotal + receivableTotal - totals.debt;

  return (
    <div className="asset-page">
      <div className="asset-summary">
        <div className="asset-sum-card">
          <span>Tổng nợ còn lại</span>
          <strong className={totals.debt > 0 ? "pl-down" : ""}>{fmt(totals.debt)}</strong>
        </div>
        <div className="asset-sum-card">
          <span>Phải chi mỗi tháng</span>
          <strong>{fmt(totals.monthly)}</strong>
          <small className="liab-sub">
            Trả nợ {fmt(totals.debtMonthly)} · Cố định {fmt(totals.fixedMonthly)}
          </small>
        </div>
        <div className="asset-sum-card">
          <span>Tài sản ròng (tài sản + phải thu − nợ)</span>
          <strong className={netWorth < 0 ? "pl-down" : ""}>{fmt(netWorth)}</strong>
        </div>
      </div>

      {/* ── Nợ hiện tại ── */}
      <div className="asset-panel">
        <div className="asset-panel-head">
          <h3 className="asset-panel-title">Nợ hiện tại</h3>
          <button className="btn btn-primary" onClick={() => openLiab("new")}>
            + Thêm
          </button>
        </div>
        {liabs.length === 0 ? (
          <p className="table-empty-text">Chưa có khoản nợ nào.</p>
        ) : (
          <div className="asset-table-wrap">
            <table className="asset-table">
              <thead>
                <tr>
                  <th>Khoản nợ</th>
                  <th>Chủ nợ</th>
                  <th className="num">Dư nợ</th>
                  <th className="num">Trả / tháng</th>
                  <th className="num">Lãi suất</th>
                  <th>Đến hạn</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {sortedLiabs.map((l) => (
                  <tr key={l.id}>
                    <td className="asset-td-name">
                      {l.name}
                      {l.note && <div className="asset-note">{l.note}</div>}
                    </td>
                    <td className="asset-td-cat">{l.lender || "—"}</td>
                    <td className="num pl-down" data-label="Dư nợ">
                      {fmt(l.remaining)}
                    </td>
                    <td className="num" data-label="Trả / tháng">
                      {fmt(l.monthlyPayment)}
                    </td>
                    <td className="num" data-label="Lãi suất">
                      {l.interestRate ? `${l.interestRate}%/năm` : "0%"}
                    </td>
                    <td className="num liab-td-due" data-label="Đến hạn">
                      <DueBadge item={l} />
                    </td>
                    <td className="asset-actions">
                      <button className="btn-icon" title="Sửa" onClick={() => openLiab(l)}>
                        ✏️
                      </button>
                      <button
                        className="btn-icon danger"
                        title="Xóa"
                        onClick={() => setDeleting({ kind: "liab", item: l })}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Chi cố định hàng tháng ── */}
      <div className="asset-panel">
        <div className="asset-panel-head">
          <h3 className="asset-panel-title">Chi tiêu cố định hàng tháng</h3>
          <button className="btn btn-primary" onClick={() => openFixed("new")}>
            + Thêm
          </button>
        </div>
        {fixed.length === 0 ? (
          <p className="table-empty-text">Chưa có khoản chi cố định nào.</p>
        ) : (
          <div className="asset-table-wrap">
            <table className="asset-table">
              <thead>
                <tr>
                  <th>Khoản chi</th>
                  <th>Loại</th>
                  <th className="num">Số tiền / tháng</th>
                  <th>Đến hạn</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {sortedFixed.map((f) => (
                  <tr key={f.id}>
                    <td className="asset-td-name">
                      {f.name}
                      {f.note && <div className="asset-note">{f.note}</div>}
                    </td>
                    <td className="asset-td-cat">{f.category}</td>
                    <td className="num" data-label="Số tiền / tháng">
                      <span>
                        {fmt(f.amount)}
                        {(f.periodMonths || 1) > 1 && (
                          <span className="liab-period">
                            Đóng {fmt(f.amount * (f.periodMonths || 1))} / {f.periodMonths} tháng
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="num liab-td-due" data-label="Đến hạn">
                      <DueBadge item={f} />
                    </td>
                    <td className="asset-actions">
                      <button className="btn-icon" title="Sửa" onClick={() => openFixed(f)}>
                        ✏️
                      </button>
                      <button
                        className="btn-icon danger"
                        title="Xóa"
                        onClick={() => setDeleting({ kind: "fixed", item: f })}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2}>Tổng mỗi tháng</td>
                  <td className="num" data-label="Tổng mỗi tháng">
                    {fmt(totals.fixedMonthly)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* ── Form nợ ── */}
      <Modal
        open={editLiab !== null}
        title={editLiab === "new" ? "Thêm khoản nợ" : "Sửa khoản nợ"}
        onClose={() => setEditLiab(null)}
      >
        <div className="form-stack">
          <div className="asset-row2">
            <div className="mform-group">
              <label className="mform-label">Tên khoản nợ</label>
              <input
                className="mform-input"
                value={liabForm.name}
                placeholder="vd: Vay mua xe"
                onChange={(e) => setLiabForm({ ...liabForm, name: e.target.value })}
              />
            </div>
            <div className="mform-group">
              <label className="mform-label">Chủ nợ</label>
              <input
                className="mform-input"
                value={liabForm.lender}
                placeholder="vd: VPBank, thẻ TCB"
                onChange={(e) => setLiabForm({ ...liabForm, lender: e.target.value })}
              />
            </div>
          </div>
          <div className="asset-row2">
            <div className="mform-group">
              <label className="mform-label">Dư nợ còn lại (VNĐ)</label>
              <input
                className="mform-input"
                type="number"
                min="0"
                value={liabForm.remaining}
                onChange={(e) => setLiabForm({ ...liabForm, remaining: e.target.value })}
              />
            </div>
            <div className="mform-group">
              <label className="mform-label">Trả mỗi tháng (VNĐ)</label>
              <input
                className="mform-input"
                type="number"
                min="0"
                value={liabForm.monthlyPayment}
                onChange={(e) => setLiabForm({ ...liabForm, monthlyPayment: e.target.value })}
              />
            </div>
          </div>
          <div className="asset-row2">
            <div className="mform-group">
              <label className="mform-label">Lãi suất (%/năm)</label>
              <input
                className="mform-input"
                type="number"
                min="0"
                step="0.1"
                value={liabForm.interestRate}
                onChange={(e) => setLiabForm({ ...liabForm, interestRate: e.target.value })}
              />
            </div>
            <div className="mform-group">
              <label className="mform-label">Ngày đến hạn (1–31)</label>
              <input
                className="mform-input"
                type="number"
                min="1"
                max="31"
                placeholder="Bỏ trống nếu không cố định"
                value={liabForm.dueDay}
                onChange={(e) => setLiabForm({ ...liabForm, dueDay: e.target.value })}
              />
            </div>
          </div>
          <div className="mform-group">
            <label className="mform-label">Ghi chú</label>
            <input
              className="mform-input"
              value={liabForm.note}
              onChange={(e) => setLiabForm({ ...liabForm, note: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <button className="btn btn-ghost" onClick={() => setEditLiab(null)}>
              Hủy
            </button>
            <button className="btn btn-primary" onClick={saveLiab}>
              Lưu
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Form chi cố định ── */}
      <Modal
        open={editFixed !== null}
        title={editFixed === "new" ? "Thêm chi cố định" : "Sửa chi cố định"}
        onClose={() => setEditFixed(null)}
      >
        <div className="form-stack">
          <div className="mform-group">
            <label className="mform-label">Tên khoản chi</label>
            <input
              className="mform-input"
              value={fixedForm.name}
              placeholder="vd: Tiền nhà, Netflix"
              onChange={(e) => setFixedForm({ ...fixedForm, name: e.target.value })}
            />
          </div>
          <div className="mform-group">
            <label className="mform-label">Loại</label>
            <select
              className="mform-select"
              value={fixedForm.category}
              onChange={(e) => setFixedForm({ ...fixedForm, category: e.target.value })}
            >
              {FIXED_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="asset-row2">
            <div className="mform-group">
              <label className="mform-label">Số tiền quy ra / tháng (VNĐ)</label>
              <input
                className="mform-input"
                type="number"
                min="0"
                value={fixedForm.amount}
                onChange={(e) => setFixedForm({ ...fixedForm, amount: e.target.value })}
              />
            </div>
            <div className="mform-group">
              <label className="mform-label">Chu kỳ đóng</label>
              <select
                className="mform-select"
                value={fixedForm.periodMonths}
                onChange={(e) => setFixedForm({ ...fixedForm, periodMonths: e.target.value })}
              >
                <option value="1">Hằng tháng</option>
                <option value="3">3 tháng / lần</option>
                <option value="6">6 tháng / lần</option>
                <option value="12">12 tháng / lần</option>
              </select>
            </div>
          </div>
          {fixedForm.periodMonths === "1" ? (
            <div className="mform-group">
              <label className="mform-label">Ngày đến hạn trong tháng (1–31)</label>
              <input
                className="mform-input"
                type="number"
                min="1"
                max="31"
                placeholder="Bỏ trống nếu không cố định"
                value={fixedForm.dueDay}
                onChange={(e) => setFixedForm({ ...fixedForm, dueDay: e.target.value })}
              />
            </div>
          ) : (
            <div className="mform-group">
              <label className="mform-label">
                Hạn đóng kế tiếp · mỗi lần đóng{" "}
                {fmt((Number(fixedForm.amount) || 0) * Number(fixedForm.periodMonths))}
              </label>
              <input
                className="mform-input"
                type="date"
                value={fixedForm.nextDueDate}
                onChange={(e) => setFixedForm({ ...fixedForm, nextDueDate: e.target.value })}
              />
            </div>
          )}
          <div className="mform-group">
            <label className="mform-label">Ghi chú</label>
            <input
              className="mform-input"
              value={fixedForm.note}
              onChange={(e) => setFixedForm({ ...fixedForm, note: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <button className="btn btn-ghost" onClick={() => setEditFixed(null)}>
              Hủy
            </button>
            <button className="btn btn-primary" onClick={saveFixed}>
              Lưu
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        message={`Xóa "${deleting?.item.name}"?`}
        confirmLabel="Xóa"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting?.kind === "liab") setLiabs((p) => p.filter((l) => l.id !== deleting.item.id));
          if (deleting?.kind === "fixed") setFixed((p) => p.filter((f) => f.id !== deleting.item.id));
          setDeleting(null);
        }}
      />
    </div>
  );
};

export default LiabilityManagement;
