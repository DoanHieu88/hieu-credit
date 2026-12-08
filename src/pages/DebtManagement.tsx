import React, { useState, useMemo, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import {
  externalId,
  externalPeople,
  isExternalId,
  loginUsers,
  personName,
} from "../utils/people";
import { Debt } from "../types";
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

// ── User debt card (mobile-first) ──────────────────────────────────────────
const UserDebtCard: React.FC<{
  debt: Debt;
  onEditNote: (v: string) => void;
  onToggleTransferred: () => void;
  isToggling?: boolean;
}> = ({ debt, onEditNote, onToggleTransferred, isToggling = false }) => {
  const c = catColors[debt.category] ?? catColors["Khác"];
  const emoji = catEmoji[debt.category] ?? "📌";
  return (
    <div className={`user-card-item${debt.transferred ? " transferred" : ""}`}>
      <div className="uci-top">
        <div
          className="uci-cat-icon"
          style={{ background: c.bg, color: c.color }}
        >
          {emoji}
        </div>
        <div className="uci-info">
          <span className="uci-name">{debt.debtName}</span>
          <span className="uci-cat" style={{ color: c.color }}>
            {debt.category}
          </span>
        </div>
        <span className="uci-amount">{fmt(debt.amount)}</span>
      </div>

      {debt.note && (
        <div className="uci-admin-note">
          <span className="uci-note-label">📋 Admin:</span>
          <span className="uci-note-text">{debt.note}</span>
        </div>
      )}

      <div className="uci-user-note">
        <span className="uci-note-label">📝 Ghi chú của tôi:</span>
        <InlineEdit
          value={debt.userNote}
          canEdit={true}
          placeholder="Thêm ghi chú cân đối..."
          onSave={onEditNote}
        />
      </div>

      <div className="uci-footer">
        <span className="uci-date">🗓 {debt.createdAt}</span>
        <button
          className={`uci-transfer-btn${debt.transferred ? " done" : ""}${isToggling ? " loading" : ""}`}
          onClick={onToggleTransferred}
          disabled={isToggling}
          title={debt.transferred ? "Bỏ tích đã chuyển" : "Đánh dấu đã chuyển"}
        >
          {isToggling ? (
            <>
              <span
                className="spinner"
                style={{
                  width: 14,
                  height: 14,
                  borderColor: "rgba(0,0,0,.15)",
                  borderTopColor: "currentColor",
                }}
              />
              Đang xử lý...
            </>
          ) : debt.transferred ? (
            <>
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
              Đã chuyển
            </>
          ) : (
            <>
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
                <circle cx="12" cy="12" r="10" />
              </svg>
              Chưa chuyển
            </>
          )}
        </button>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
type FormData = {
  userId: string;
  category: string;
  debtName: string;
  amount: string;
  note: string;
  userNote: string;
  /** Tên người ngoài khi chọn "Người khác" trong dropdown */
  newPerson: string;
  /** Chế độ chia tiền nhiều người */
  split: boolean;
  splitIds: string[];
  includeMe: boolean;
};
const NEW_PERSON = "__new__";
const emptyForm = (userId: string): FormData => ({
  userId,
  category: CATEGORIES[0],
  debtName: "",
  amount: "",
  note: "",
  userNote: "",
  newPerson: "",
  split: false,
  splitIds: [],
  includeMe: true,
});

const fmtVnd = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

/** Chia đều, làm tròn LÊN tới 1.000đ cho dễ chuyển khoản */
const splitShare = (total: number, people: number) =>
  people > 0 ? Math.ceil(total / people / 1000) * 1000 : 0;

const DebtManagement: React.FC = () => {
  const { currentUser, isAdmin } = useAuth();
  const {
    getDebtsByUser,
    getAllDebts,
    addDebt,
    updateDebt,
    deleteDebt,
    clearDebtsByUser,
    markAllDebtsTransferredByUser,
    getAllExpenses,
    getExpensesByUser,
    loading,
  } = useData();
  const { showToast } = useToast();

  // User đăng nhập + người ngoài (suy ra từ dữ liệu nợ / chi tiêu)
  const users = useMemo(
    () => [...loginUsers, ...externalPeople(getAllDebts(), getAllExpenses())],
    [getAllDebts, getAllExpenses],
  );
  const [newSplitPerson, setNewSplitPerson] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<Debt | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [clearUserId, setClearUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm(users[0]?.id ?? ""));

  const rawDebts = useMemo(() => {
    if (isAdmin())
      return selectedUserId === "all"
        ? getAllDebts()
        : getDebtsByUser(selectedUserId);
    return getDebtsByUser(currentUser!.id);
  }, [isAdmin, selectedUserId, getAllDebts, getDebtsByUser, currentUser]);

  const filtered = useMemo(() => {
    let list = rawDebts;
    const q = search.toLowerCase();
    if (q)
      list = list.filter(
        (d) =>
          d.category.toLowerCase().includes(q) ||
          d.debtName.toLowerCase().includes(q) ||
          d.note.toLowerCase().includes(q) ||
          d.userNote.toLowerCase().includes(q),
      );
    if (catFilter !== "all")
      list = list.filter((d) => d.category === catFilter);
    return list;
  }, [rawDebts, search, catFilter]);

  const myExpenses = isAdmin()
    ? getAllExpenses()
    : getExpensesByUser(currentUser!.id);

  const total = filtered.reduce((s, d) => s + d.amount, 0);
  const totalExpense = myExpenses.reduce((s, e) => s + e.amount, 0);
  const transferredAmount = filtered
    .filter((d) => d.transferred)
    .reduce((s, d) => s + d.amount, 0);
  const remainingAmount = total - transferredAmount - totalExpense;
  const transferredCount = filtered.filter((d) => d.transferred).length;
  const allTransferred =
    filtered.length > 0 && transferredCount === filtered.length;
  const getUserName = personName;

  const openAdd = () => {
    setForm(emptyForm(isAdmin() ? (users[0]?.id ?? "") : currentUser!.id));
    setAddOpen(true);
  };
  const openEdit = (d: Debt) => {
    setEditItem(d);
    setForm({
      userId: d.userId,
      category: d.category,
      debtName: d.debtName,
      amount: String(d.amount),
      note: d.note,
      userNote: d.userNote,
      newPerson: "",
      split: false,
      splitIds: [],
      includeMe: true,
    });
  };

  const splitCount = form.splitIds.length + (form.includeMe ? 1 : 0);
  const splitTotal = Number(String(form.amount).replace(/[^0-9]/g, "")) || 0;
  const share = splitShare(splitTotal, splitCount);

  const toggleSplitId = (id: string) =>
    setForm((prev) => ({
      ...prev,
      splitIds: prev.splitIds.includes(id)
        ? prev.splitIds.filter((x) => x !== id)
        : [...prev.splitIds, id],
    }));

  const addSplitPerson = () => {
    const name = newSplitPerson.trim();
    if (!name) return;
    const id = externalId(name);
    setForm((prev) =>
      prev.splitIds.includes(id) ? prev : { ...prev, splitIds: [...prev.splitIds, id] },
    );
    setNewSplitPerson("");
  };

  // Chia tiền: tạo 1 khoản nợ cho mỗi người được chọn (trừ mình)
  const handleSplitSave = async () => {
    if (!form.debtName.trim() || !splitTotal) {
      showToast("Nhập tên khoản và số tiền", "error");
      return;
    }
    if (form.splitIds.length === 0) {
      showToast("Chọn ít nhất 1 người để chia", "error");
      return;
    }
    const splitNote = `Chia ${fmtVnd(splitTotal)} / ${splitCount} người${
      form.includeMe ? " (gồm mình)" : ""
    }`;
    setSaving(true);
    let done = 0;
    try {
      // Tuần tự để Apps Script không bị ghi chồng
      for (const userId of form.splitIds) {
        await addDebt({
          userId,
          category: form.category,
          debtName: form.debtName.trim(),
          amount: share,
          note: form.note.trim() ? `${splitNote} · ${form.note.trim()}` : splitNote,
          userNote: "",
          transferred: false,
        });
        done++;
      }
      showToast(`Đã chia ${fmtVnd(share)} cho ${done} người`);
      setAddOpen(false);
    } catch {
      showToast(
        `Lỗi sau khi đã thêm ${done}/${form.splitIds.length} người — kiểm tra lại danh sách`,
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!editItem && form.split) return handleSplitSave();
    if (!form.debtName.trim() || !form.amount) return;
    const amount = Number(String(form.amount).replace(/[^0-9]/g, ""));
    if (!amount) return;
    let userId = isAdmin() ? form.userId : currentUser!.id;
    if (isAdmin() && userId === NEW_PERSON) {
      if (!form.newPerson.trim()) {
        showToast("Nhập tên người nợ", "error");
        return;
      }
      userId = externalId(form.newPerson);
    }
    setSaving(true);
    try {
      const payload = {
        userId,
        category: form.category,
        debtName: form.debtName.trim(),
        amount,
        note: form.note,
        userNote: form.userNote,
        transferred: false,
      };
      if (editItem) {
        await updateDebt(editItem.id, payload);
        setEditItem(null);
      } else {
        await addDebt(payload);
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
      await deleteDebt(deleteId);
      setDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };
  const handleMarkAllTransferred = async (transferred: boolean) => {
    if (!currentUser) return;
    setMarkingAll(true);
    try {
      await markAllDebtsTransferredByUser(currentUser.id, transferred);
      showToast("OK! Hiếu ghi nhận nhé !!");
    } catch {
      showToast("Có lỗi xảy ra, thử lại sau!", "error");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleToggleTransferred = async (
    debtId: string,
    transferred: boolean,
  ) => {
    setTogglingId(debtId);
    try {
      await updateDebt(debtId, { transferred });
      showToast("OK! Hiếu ghi nhận nhé !!");
    } catch {
      showToast("Có lỗi xảy ra, thử lại sau!", "error");
    } finally {
      setTogglingId(null);
    }
  };

  const handleClearDebts = async () => {
    if (!clearUserId) return;
    setClearing(true);
    try {
      await clearDebtsByUser(clearUserId);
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
      {isAdmin() && !isEditMode && (
        <label className="split-toggle">
          <input
            type="checkbox"
            checked={form.split}
            onChange={(e) => setForm((prev) => ({ ...prev, split: e.target.checked }))}
          />
          <span>
            <strong>Chia tiền cho nhiều người</strong>
            <small>Nhập tổng tiền đã chi, chọn người — mỗi người được ghi nợ phần của mình</small>
          </span>
        </label>
      )}
      {isAdmin() && !(form.split && !isEditMode) && (
        <div className="mform-group">
          <label className="mform-label">Tài khoản</label>
          <select
            name="userId"
            className="mform-select"
            value={form.userId}
            onChange={handleFormChange}
          >
            <optgroup label="Tài khoản đăng nhập">
              {loginUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Người ngoài (không đăng nhập)">
              {users
                .filter((u) => isExternalId(u.id))
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              <option value={NEW_PERSON}>➕ Người khác (nhập tên)…</option>
            </optgroup>
          </select>
          {form.userId === NEW_PERSON && (
            <input
              type="text"
              name="newPerson"
              className="mform-input"
              style={{ marginTop: 8 }}
              placeholder="Tên người nợ, vd: Tuấn"
              value={form.newPerson}
              onChange={handleFormChange}
              autoFocus
            />
          )}
        </div>
      )}
      {isAdmin() && form.split && !isEditMode && (
        <div className="mform-group">
          <label className="mform-label">Chia cho</label>
          <div className="split-people">
            <label className={`split-chip${form.includeMe ? " on" : ""}`}>
              <input
                type="checkbox"
                checked={form.includeMe}
                onChange={(e) => setForm((prev) => ({ ...prev, includeMe: e.target.checked }))}
              />
              Mình
            </label>
            {Array.from(
              new Set([...users.map((u) => u.id), ...form.splitIds]),
            ).map((id) => (
              <label key={id} className={`split-chip${form.splitIds.includes(id) ? " on" : ""}`}>
                <input
                  type="checkbox"
                  checked={form.splitIds.includes(id)}
                  onChange={() => toggleSplitId(id)}
                />
                {personName(id)}
                {isExternalId(id) && <em>ngoài</em>}
              </label>
            ))}
          </div>
          <div className="split-add">
            <input
              className="mform-input"
              placeholder="Thêm người ngoài, vd: Tuấn"
              value={newSplitPerson}
              onChange={(e) => setNewSplitPerson(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSplitPerson();
                }
              }}
            />
            <button type="button" className="btn btn-ghost" onClick={addSplitPerson}>
              Thêm
            </button>
          </div>
          <div className="split-preview">
            {splitTotal && splitCount ? (
              <>
                {fmtVnd(splitTotal)} ÷ {splitCount} người ≈ <strong>{fmtVnd(share)}</strong> /
                người
                <small>
                  Ghi nợ cho {form.splitIds.length} người
                  {form.splitIds.length > 0 && `: ${form.splitIds.map(personName).join(", ")}`}
                  {form.includeMe && " · mình tự trả phần của mình"}
                  {share * splitCount !== splitTotal && " · đã làm tròn lên 1.000đ"}
                </small>
              </>
            ) : (
              "Nhập số tiền và chọn người để xem mỗi người trả bao nhiêu"
            )}
          </div>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className="mform-group">
          <label className="mform-label">Loại nợ</label>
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
          <label className="mform-label">
            {form.split && !isEditMode ? "Tổng tiền đã chi (VNĐ)" : "Số tiền (VNĐ)"}
          </label>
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
          Tên khoản nợ <span style={{ color: "var(--danger)" }}>*</span>
        </label>
        <input
          type="text"
          name="debtName"
          className="mform-input"
          placeholder="VD: Tiền thuê nhà tháng 8..."
          value={form.debtName}
          onChange={handleFormChange}
        />
      </div>
      {isAdmin() && (
        <div className="mform-group">
          <label className="mform-label">Ghi chú (Admin)</label>
          <textarea
            name="note"
            className="mform-textarea"
            placeholder="Ghi chú nội bộ của admin"
            value={form.note}
            onChange={handleFormChange}
          />
        </div>
      )}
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
          className="btn btn-primary"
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
          ) : form.split ? (
            `Chia cho ${form.splitIds.length} người`
          ) : (
            "Thêm mới"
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
        {/* Summary bar */}
        <div className="user-summary-bar">
          <div className="usb-item">
            <span className="usb-label">Tổng dư nợ</span>
            <span className="usb-value red">{fmt(total)}</span>
          </div>
          <div className="usb-divider" />
          <div className="usb-item">
            <span className="usb-label">Đã chuyển</span>
            <span className="usb-value" style={{ color: "var(--success)" }}>
              {fmt(transferredAmount)}
            </span>
          </div>
          <div className="usb-divider" />
          <div className="usb-item">
            <span className="usb-label">Còn phải trả</span>
            <span
              className="usb-value"
              style={{
                color: remainingAmount > 0 ? "var(--danger)" : "var(--success)",
                fontWeight: 700,
              }}
            >
              {fmt(remainingAmount)}
            </span>
          </div>
          <button
            className={`usb-mark-all-btn${allTransferred ? " done" : ""}${markingAll ? " loading" : ""}`}
            onClick={() => handleMarkAllTransferred(!allTransferred)}
            disabled={markingAll || filtered.length === 0}
            title={
              allTransferred ? "Bỏ tích tất cả" : "Đánh dấu đã chuyển tất cả"
            }
          >
            {markingAll ? (
              <>
                <span
                  className="spinner"
                  style={{
                    width: 14,
                    height: 14,
                    borderColor: "rgba(255,255,255,.3)",
                    borderTopColor: "#fff",
                  }}
                />
                Đang xử lý...
              </>
            ) : allTransferred ? (
              <>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Đã chuyển tất cả
              </>
            ) : (
              <>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Chuyển tất cả
              </>
            )}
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
            placeholder="Tìm khoản nợ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Cards */}
        {filtered.length === 0 ? (
          <div className="table-empty" style={{ padding: "48px 0" }}>
            <div className="table-empty-icon">📭</div>
            <div className="table-empty-text">Không có khoản nợ nào</div>
          </div>
        ) : (
          <div className="user-card-list">
            {filtered.map((d) => (
              <UserDebtCard
                key={d.id}
                debt={d}
                onEditNote={(v) => updateDebt(d.id, { userNote: v })}
                onToggleTransferred={() =>
                  handleToggleTransferred(d.id, !d.transferred)
                }
                isToggling={togglingId === d.id}
              />
            ))}
          </div>
        )}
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
            title={`Xóa tất cả dư nợ của ${u.name}`}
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
            Xóa nợ {u.name}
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
            placeholder="Tìm theo tên, loại nợ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="dm-filter">
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
          >
            <option value="all">Tất cả loại</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <svg
            width="16"
            height="16"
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
          Thêm khoản nợ
        </button>
      </div>

      <div className="table-card">
        <div className="table-header">
          <span className="table-header-title">
            {selectedUserId === "all"
              ? "Tất cả dư nợ"
              : `Dư nợ — ${getUserName(selectedUserId)}`}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                fontSize: ".85rem",
                fontWeight: 700,
                color: "var(--danger)",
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
                <th>Loại nợ</th>
                <th>Tên khoản nợ</th>
                <th>Số tiền</th>
                <th>Ghi chú Admin</th>
                <th>Ghi chú User</th>
                <th>Đã chuyển</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <div className="table-empty">
                      <div className="table-empty-icon">📭</div>
                      <div className="table-empty-text">
                        Không có khoản nợ nào
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d.id}>
                    <td className="td-owner">{getUserName(d.userId)}</td>
                    <td>
                      <CatBadge cat={d.category} />
                    </td>
                    <td className="td-category">{d.debtName}</td>
                    <td className="td-amount">{fmt(d.amount)}</td>
                    <td className="td-note">
                      <InlineEdit
                        value={d.note}
                        canEdit={true}
                        placeholder="Thêm ghi chú admin"
                        onSave={(v) => updateDebt(d.id, { note: v })}
                      />
                    </td>
                    <td className="td-note">
                      <span className={d.userNote ? "note-text" : "no-note"}>
                        {d.userNote || "—"}
                      </span>
                    </td>
                    <td className="td-transferred">
                      <span
                        className={`transfer-badge${d.transferred ? " yes" : " no"}`}
                      >
                        {d.transferred ? "✓ Đã chuyển" : "Chưa"}
                      </span>
                    </td>
                    <td className="td-date">{d.createdAt}</td>
                    <td>
                      <div className="td-actions">
                        <button
                          className="btn-icon"
                          onClick={() => openEdit(d)}
                          title="Sửa"
                        >
                          <svg
                            width="15"
                            height="15"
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
                        </button>
                        <button
                          className="btn-icon danger"
                          onClick={() => setDeleteId(d.id)}
                          title="Xóa"
                        >
                          <svg
                            width="15"
                            height="15"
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
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={addOpen}
        title="Thêm khoản nợ mới"
        onClose={() => setAddOpen(false)}
        size="lg"
      >
        {renderForm(false)}
      </Modal>
      <Modal
        open={!!editItem}
        title="Chỉnh sửa khoản nợ"
        onClose={() => setEditItem(null)}
        size="lg"
      >
        {renderForm(true)}
      </Modal>
      <ConfirmDialog
        open={!!deleteId}
        title="Xác nhận xóa"
        message="Bạn có chắc chắn muốn xóa khoản nợ này?"
        confirmLabel="Xóa"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteId(null)}
      />
      <ConfirmDialog
        open={!!clearUserId}
        title="Xóa toàn bộ dư nợ"
        message={`Xóa TẤT CẢ dư nợ của ${clearUserId ? getUserName(clearUserId) : ""}?`}
        confirmLabel="Xóa tất cả"
        danger
        loading={clearing}
        onConfirm={handleClearDebts}
        onCancel={() => !clearing && setClearUserId(null)}
      />
    </div>
  );
};

export default DebtManagement;
