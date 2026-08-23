import React, { useState, useMemo, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import usersData from "../data/users.json";
import { Expense, User } from "../types";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import "../components/ConfirmDialog.css";
import "./DebtManagement.css";

const fmt = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    n,
  );

const CATEGORIES = [
  "Ăn uống",
  "Nhà ở",
  "Điện thoại",
  "Mua sắm",
  "Giải trí",
  "Y tế",
  "Giáo dục",
  "Đi lại",
  "Khác",
];

const catColors: Record<string, { bg: string; color: string }> = {
  "Ăn uống": { bg: "#fef3c7", color: "#92400e" },
  "Nhà ở": { bg: "#dbeafe", color: "#1e40af" },
  "Điện thoại": { bg: "#e0e7ff", color: "#3730a3" },
  "Mua sắm": { bg: "#fce7f3", color: "#9d174d" },
  "Giải trí": { bg: "#d1fae5", color: "#065f46" },
  "Y tế": { bg: "#fee2e2", color: "#991b1b" },
  "Giáo dục": { bg: "#f0fdf4", color: "#14532d" },
  "Đi lại": { bg: "#f0f9ff", color: "#0c4a6e" },
  Khác: { bg: "#f1f5f9", color: "#475569" },
};
const catEmoji: Record<string, string> = {
  "Ăn uống": "🍜",
  "Nhà ở": "🏠",
  "Điện thoại": "📱",
  "Mua sắm": "🛍️",
  "Giải trí": "🎉",
  "Y tế": "💊",
  "Giáo dục": "📚",
  "Đi lại": "🚗",
  Khác: "📌",
};

const CatBadge: React.FC<{ cat: string }> = ({ cat }) => {
  const c = catColors[cat] ?? catColors["Khác"];
  return (
    <span className="cat-badge" style={{ background: c.bg, color: c.color }}>
      {cat}
    </span>
  );
};

// ── Shared inline edit ─────────────────────────────────────────────────────
interface InlineEditProps {
  value: string;
  canEdit: boolean;
  placeholder?: string;
  onSave: (v: string) => void;
}
const InlineEdit: React.FC<InlineEditProps> = ({
  value,
  canEdit,
  placeholder = "—",
  onSave,
}) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);
  const [savedVal, setSavedVal] = useState(value);
  useEffect(() => {
    if (!editing) {
      setVal(value);
      setSavedVal(value);
    }
  }, [value, editing]);

  if (!canEdit)
    return (
      <span className={value ? "note-text" : "no-note"}>{value || "—"}</span>
    );
  if (editing)
    return (
      <div className="note-edit-wrap">
        <input
          className="note-edit-input"
          value={val}
          autoFocus
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onSave(val);
              setEditing(false);
            }
            if (e.key === "Escape") {
              setVal(savedVal);
              setEditing(false);
            }
          }}
        />
        <button
          className="btn-icon"
          onClick={() => {
            onSave(val);
            setEditing(false);
          }}
          title="Lưu"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </button>
        <button
          className="btn-icon danger"
          onClick={() => {
            setVal(savedVal);
            setEditing(false);
          }}
          title="Hủy"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    );
  return (
    <span
      className={value ? "note-text" : "no-note"}
      style={{ cursor: "pointer" }}
      onClick={() => {
        setVal(value);
        setSavedVal(value);
        setEditing(true);
      }}
      title="Tap để sửa"
    >
      {value || `✏️ ${placeholder}`}
    </span>
  );
};

// ── User expense card (mobile-first) ───────────────────────────────────────
const UserExpenseCard: React.FC<{
  expense: Expense;
  onEdit: () => void;
  onDelete: () => void;
  onEditNote: (v: string) => void;
  onToggleTransferred: () => void;
  isDeleting?: boolean;
  isToggling?: boolean;
}> = ({
  expense,
  onEdit,
  onDelete,
  onEditNote,
  onToggleTransferred,
  isDeleting = false,
  isToggling = false,
}) => {
  const c = catColors[expense.category] ?? catColors["Khác"];
  const emoji = catEmoji[expense.category] ?? "📌";
  return (
    <div
      className={`user-card-item expense${expense.transferred ? " transferred" : ""}`}
    >
      <div className="uci-top">
        <div
          className="uci-cat-icon"
          style={{ background: c.bg, color: c.color }}
        >
          {emoji}
        </div>
        <div className="uci-info">
          <span className="uci-name">{expense.expenseName}</span>
          <span className="uci-cat" style={{ color: c.color }}>
            {expense.category}
          </span>
        </div>
        <span className="uci-amount green">{fmt(expense.amount)}</span>
      </div>

      {expense.note && (
        <div className="uci-admin-note">
          <span className="uci-note-label">📋 Admin:</span>
          <span className="uci-note-text">{expense.note}</span>
        </div>
      )}

      <div className="uci-user-note">
        <span className="uci-note-label">📝 Ghi chú của tôi:</span>
        <InlineEdit
          value={expense.userNote}
          canEdit={true}
          placeholder="Thêm ghi chú cân đối..."
          onSave={onEditNote}
        />
      </div>

      <div className="uci-footer">
        <span className="uci-date">🗓 {expense.paidAt}</span>
        <div className="uci-actions">
          <button
            className="uci-btn-edit"
            onClick={onEdit}
            title="Sửa"
            disabled={isDeleting}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Sửa
          </button>
          <button
            className={`uci-btn-delete${isDeleting ? " loading" : ""}`}
            onClick={onDelete}
            title="Xóa"
            disabled={isDeleting}
          >
            {isDeleting ? (
              <span
                className="spinner"
                style={{
                  width: 13,
                  height: 13,
                  borderColor: "rgba(239,68,68,.3)",
                  borderTopColor: "var(--danger)",
                }}
              />
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
            )}
            {isDeleting ? "Đang xóa..." : "Xóa"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
type FormData = {
  userId: string;
  category: string;
  expenseName: string;
  amount: string;
  note: string;
  userNote: string;
};
const emptyForm = (userId: string): FormData => ({
  userId,
  category: CATEGORIES[0],
  expenseName: "",
  amount: "",
  note: "",
  userNote: "",
});

const ExpenseManagement: React.FC = () => {
  const { currentUser, isAdmin } = useAuth();
  const {
    getExpensesByUser,
    getAllExpenses,
    addExpense,
    updateExpense,
    deleteExpense,
    clearExpensesByUser,
    markAllExpensesTransferredByUser,
    loading,
  } = useData();

  const users = (usersData as User[]).filter((u) => u.role === "user");
  const [selectedUserId, setSelectedUserId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<Expense | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [clearUserId, setClearUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm(currentUser?.id ?? ""));

  const rawExpenses = useMemo(() => {
    if (isAdmin())
      return selectedUserId === "all"
        ? getAllExpenses()
        : getExpensesByUser(selectedUserId);
    return getExpensesByUser(currentUser!.id);
  }, [isAdmin, selectedUserId, getAllExpenses, getExpensesByUser, currentUser]);

  const filtered = useMemo(() => {
    let list = rawExpenses;
    const q = search.toLowerCase();
    if (q)
      list = list.filter(
        (e) =>
          e.category.toLowerCase().includes(q) ||
          e.expenseName.toLowerCase().includes(q) ||
          e.userNote.toLowerCase().includes(q),
      );
    if (catFilter !== "all")
      list = list.filter((e) => e.category === catFilter);
    return list;
  }, [rawExpenses, search, catFilter]);

  const total = filtered.reduce((s, e) => s + e.amount, 0);
  const transferredCount = filtered.filter((e) => e.transferred).length;
  const allTransferred =
    filtered.length > 0 && transferredCount === filtered.length;
  const getUserName = (id: string) =>
    (usersData as User[]).find((u) => u.id === id)?.name ?? id;

  const openAdd = () => {
    setForm(emptyForm(currentUser!.id));
    setAddOpen(true);
  };
  const openEdit = (e: Expense) => {
    setEditItem(e);
    setForm({
      userId: e.userId,
      category: e.category,
      expenseName: e.expenseName,
      amount: String(e.amount),
      note: e.note,
      userNote: e.userNote,
    });
  };
  const handleSave = async () => {
    if (!form.expenseName.trim() || !form.amount) return;
    const amount = Number(String(form.amount).replace(/[^0-9]/g, ""));
    if (!amount) return;
    setSaving(true);
    try {
      const payload = {
        userId: currentUser!.id,
        category: form.category,
        expenseName: form.expenseName.trim(),
        amount,
        note: form.note,
        userNote: form.userNote,
        transferred: false,
      };
      if (editItem) {
        await updateExpense(editItem.id, payload);
        setEditItem(null);
      } else {
        await addExpense(payload);
        setAddOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteExpense(deleteId);
      setDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };
  const handleMarkAllTransferred = async (transferred: boolean) => {
    if (!currentUser) return;
    setMarkingAll(true);
    try {
      await markAllExpensesTransferredByUser(currentUser.id, transferred);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleToggleTransferred = async (
    expenseId: string,
    transferred: boolean,
  ) => {
    setTogglingId(expenseId);
    try {
      await updateExpense(expenseId, { transferred });
    } finally {
      setTogglingId(null);
    }
  };

  const handleClearExpenses = async () => {
    if (!clearUserId) return;
    setClearing(true);
    try {
      await clearExpensesByUser(clearUserId);
      setClearUserId(null);
    } finally {
      setClearing(false);
    }
  };
  const handleFormChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const renderForm = (isEditMode: boolean) => (
    <div className="form-stack">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className="mform-group">
          <label className="mform-label">Danh mục</label>
          <select
            name="category"
            className="mform-select"
            value={form.category}
            onChange={handleFormChange}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="mform-group">
          <label className="mform-label">Số tiền (VNĐ)</label>
          <input
            type="number"
            name="amount"
            className="mform-input"
            placeholder="Nhập số tiền"
            value={form.amount}
            onChange={handleFormChange}
            min="0"
          />
        </div>
      </div>
      <div className="mform-group">
        <label className="mform-label">
          Tên khoản chi <span style={{ color: "var(--danger)" }}>*</span>
        </label>
        <input
          type="text"
          name="expenseName"
          className="mform-input"
          placeholder="VD: Trả góp kỳ 3, Tiền ăn tuần 2..."
          value={form.expenseName}
          onChange={handleFormChange}
        />
      </div>
      <div className="mform-group">
        <label className="mform-label">Ghi chú cân đối</label>
        <textarea
          name="userNote"
          className="mform-textarea"
          placeholder="Ghi chú để cân đối, nhắc nhở bản thân..."
          value={form.userNote}
          onChange={handleFormChange}
        />
      </div>
      <div className="form-actions">
        <button
          className="btn btn-ghost"
          onClick={() => {
            setAddOpen(false);
            setEditItem(null);
          }}
        >
          Hủy
        </button>
        <button
          className="btn btn-success"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? (
            <span
              className="spinner"
              style={{
                borderColor: "rgba(255,255,255,.3)",
                borderTopColor: "#fff",
              }}
            />
          ) : isEditMode ? (
            "Cập nhật"
          ) : (
            "Thêm chi tiêu"
          )}
        </button>
      </div>
    </div>
  );

  if (loading)
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 200,
        }}
      >
        <span className="spinner-lg" />
      </div>
    );

  // ── USER view: card layout ─────────────────────────────────────────────────
  if (!isAdmin()) {
    return (
      <div className="dm-page">
        {/* Summary + add button */}
        <div className="user-summary-bar">
          <div className="usb-item">
            <span className="usb-label">Tổng đã chi</span>
            <span className="usb-value green">{fmt(total)}</span>
          </div>
          <div className="usb-divider" />
          <div className="usb-item">
            <span className="usb-label">Số khoản</span>
            <span className="usb-value">{filtered.length} khoản</span>
          </div>
          <button
            className="usb-add-btn"
            style={{ width: "100%" }}
            onClick={openAdd}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="dm-search" style={{ minWidth: "unset" }}>
          <span className="dm-search-icon">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            placeholder="Tìm khoản chi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Cards */}
        {filtered.length === 0 ? (
          <div className="table-empty" style={{ padding: "48px 0" }}>
            <div className="table-empty-icon">📭</div>
            <div className="table-empty-text">
              Chưa mua cho tui cái gì cả !??
            </div>
          </div>
        ) : (
          <div className="user-card-list">
            {filtered.map((e) => (
              <UserExpenseCard
                key={e.id}
                expense={e}
                onEdit={() => openEdit(e)}
                onDelete={() => setDeleteId(e.id)}
                onEditNote={(v) => updateExpense(e.id, { userNote: v })}
                onToggleTransferred={() =>
                  handleToggleTransferred(e.id, !e.transferred)
                }
                isDeleting={deleting && deleteId === e.id}
                isToggling={togglingId === e.id}
              />
            ))}
          </div>
        )}

        <Modal
          open={addOpen}
          title="Thêm khoản chi tiêu"
          onClose={() => setAddOpen(false)}
          size="md"
        >
          {renderForm(false)}
        </Modal>
        <Modal
          open={!!editItem}
          title="Chỉnh sửa chi tiêu"
          onClose={() => setEditItem(null)}
          size="md"
        >
          {renderForm(true)}
        </Modal>
        <ConfirmDialog
          open={!!deleteId}
          title="Xác nhận xóa"
          message="Bạn có chắc chắn muốn xóa khoản chi tiêu này?"
          confirmLabel="Xóa"
          danger
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => !deleting && setDeleteId(null)}
        />
      </div>
    );
  }

  // ── ADMIN view: table ──────────────────────────────────────────────────────
  return (
    <div className="dm-page">
      <div className="user-tabs">
        <button
          className={`user-tab${selectedUserId === "all" ? " active" : ""}`}
          onClick={() => setSelectedUserId("all")}
        >
          Tất cả
        </button>
        {users.map((u) => (
          <button
            key={u.id}
            className={`user-tab${selectedUserId === u.id ? " active" : ""}`}
            onClick={() => setSelectedUserId(u.id)}
          >
            {u.name}
          </button>
        ))}
        <div className="tab-divider" />
        {users.map((u) => (
          <button
            key={`clear-${u.id}`}
            className="user-tab-clear"
            onClick={() => setClearUserId(u.id)}
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
            Xóa chi {u.name}
          </button>
        ))}
      </div>

      <div className="dm-toolbar">
        <div className="dm-search">
          <span className="dm-search-icon">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            placeholder="Tìm theo tên, danh mục..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="dm-filter">
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
          >
            <option value="all">Tất cả danh mục</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-card">
        <div className="table-header">
          <span className="table-header-title">
            {selectedUserId === "all"
              ? "Tất cả chi tiêu"
              : `Chi tiêu — ${getUserName(selectedUserId)}`}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                fontSize: ".85rem",
                fontWeight: 700,
                color: "var(--success)",
              }}
            >
              {fmt(total)}
            </span>
            <span className="table-count">{filtered.length} khoản</span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Danh mục</th>
                <th>Tên khoản chi</th>
                <th>Số tiền</th>
                <th>Ghi chú Admin</th>
                <th>Ghi chú User</th>
                <th>Ngày chi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="table-empty">
                      <div className="table-empty-icon">📭</div>
                      <div className="table-empty-text">
                        Chưa có mua cho tui được gì cả !??
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((e) => (
                  <tr key={e.id}>
                    <td className="td-owner">{getUserName(e.userId)}</td>
                    <td>
                      <CatBadge cat={e.category} />
                    </td>
                    <td className="td-category">{e.expenseName}</td>
                    <td className="td-amount-green">{fmt(e.amount)}</td>
                    <td className="td-note">
                      <InlineEdit
                        value={e.note}
                        canEdit={true}
                        placeholder="Ghi chú admin"
                        onSave={(v) => updateExpense(e.id, { note: v })}
                      />
                    </td>
                    <td className="td-note">
                      <span className={e.userNote ? "note-text" : "no-note"}>
                        {e.userNote || "—"}
                      </span>
                    </td>
                    <td className="td-date">{e.paidAt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={!!clearUserId}
        title="Xóa toàn bộ chi tiêu"
        message={`Xóa TẤT CẢ chi tiêu của ${clearUserId ? getUserName(clearUserId) : ""}?`}
        confirmLabel="Xóa tất cả"
        danger
        loading={clearing}
        onConfirm={handleClearExpenses}
        onCancel={() => !clearing && setClearUserId(null)}
      />
    </div>
  );
};

export default ExpenseManagement;
