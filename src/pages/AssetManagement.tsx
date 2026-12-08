import React, { useEffect, useMemo, useState } from "react";
import { Asset } from "../types";
import { useToast } from "../context/ToastContext";
import { useData } from "../context/DataContext";
import { useNavigate } from "react-router-dom";
import { computeReceivables, isReceivableRow, receivableToAsset } from "../utils/receivables";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import { ASSETS_KEY, readAssets } from "../utils/assetStore";
import {
  PRICES_EVENT,
  PriceSnapshot,
  applyPrices,
  getLatestSnapshot,
  syncPricesOnce,
} from "../utils/priceSync";
import "./DebtManagement.css";
import "./AssetManagement.css";

const CATEGORIES_KEY = "debtapp_asset_categories";
const DEFAULT_CATEGORIES = ["Tiền mặt", "Ngân hàng", "Chứng khoán", "Crypto", "Vàng"];
const CHART_COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#3b82f6",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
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

const emptyForm = {
  name: "",
  category: "",
  cost: "",
  value: "",
  note: "",
  priceSource: "",
  symbol: "",
  quantity: "",
};

const fmtQty = (n: number) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 8 }).format(n);
const fmtPrice = (a: Asset) =>
  a.lastPrice === undefined
    ? ""
    : a.priceSource === "binance"
      ? `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 4 }).format(a.lastPrice)} USDT`
      : fmt(a.lastPrice);

// ── Donut chart ────────────────────────────────────────────────────────────
const DonutChart: React.FC<{ slices: { label: string; value: number; color: string }[] }> = ({
  slices,
}) => {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = 70;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="asset-chart">
      <svg viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="Phân chia tài sản">
        <g transform="rotate(-90 100 100)">
          {slices.map((s) => {
            const len = (s.value / total) * c;
            const el = (
              <circle
                key={s.label}
                cx="100"
                cy="100"
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth="36"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
        </g>
        <text x="100" y="96" textAnchor="middle" className="asset-chart-cap">
          Tổng tài sản
        </text>
        <text x="100" y="116" textAnchor="middle" className="asset-chart-total">
          {new Intl.NumberFormat("vi-VN", { notation: "compact" }).format(total)}
        </text>
      </svg>
      <ul className="asset-legend">
        {slices.map((s) => (
          <li key={s.label}>
            <span className="asset-dot" style={{ background: s.color }} />
            <span className="asset-legend-name">{s.label}</span>
            <span className="asset-legend-val">
              {((s.value / total) * 100).toFixed(1)}% · {fmt(s.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

// ── Page ───────────────────────────────────────────────────────────────────
const AssetManagement: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { debts, expenses } = useData();
  const [assets, setAssets] = useState<Asset[]>(readAssets);
  // Bổ sung danh mục mà tài sản đang dùng nhưng chưa có trong danh sách (vd từ seed)
  const [categories, setCategories] = useState<string[]>(() =>
    Array.from(
      new Set([...load<string[]>(CATEGORIES_KEY, DEFAULT_CATEGORIES), ...assets.map((a) => a.category)]),
    ),
  );
  const [editing, setEditing] = useState<Asset | "new" | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [newCategory, setNewCategory] = useState("");
  const [deleting, setDeleting] = useState<Asset | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [snapshot, setSnapshot] = useState<PriceSnapshot | null>(getLatestSnapshot);

  // Giá chỉ lấy 1 lần mỗi lần tải trang (F5) — xem utils/priceSync.ts
  useEffect(() => {
    const onPrices = (e: Event) => {
      const snap = (e as CustomEvent<PriceSnapshot>).detail;
      setSnapshot(snap);
      setAssets((prev) => applyPrices(prev, snap));
    };
    window.addEventListener(PRICES_EVENT, onPrices);
    syncPricesOnce();
    return () => window.removeEventListener(PRICES_EVENT, onPrices);
  }, []);

  useEffect(() => {
    localStorage.setItem(ASSETS_KEY, JSON.stringify(assets));
  }, [assets]);
  useEffect(() => {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
  }, [categories]);

  // Dư nợ người khác đang nợ mình (tab Dư Nợ) → dòng "Phải thu" chỉ đọc
  const receivableRows = useMemo(
    () => computeReceivables(debts, expenses).map(receivableToAsset),
    [debts, expenses],
  );
  const allAssets = useMemo(() => [...assets, ...receivableRows], [assets, receivableRows]);

  const totals = useMemo(() => {
    const cost = allAssets.reduce((s, a) => s + a.cost, 0);
    const value = allAssets.reduce((s, a) => s + a.value, 0);
    return { cost, value, pl: value - cost };
  }, [allAssets]);

  // Danh mục đang có tài sản (theo thứ tự danh sách danh mục) để làm bộ lọc
  const filterOptions = useMemo(
    () =>
      Array.from(new Set([...categories, ...allAssets.map((a) => a.category)]))
        .map((c) => ({ name: c, count: allAssets.filter((a) => a.category === c).length }))
        .filter((o) => o.count > 0),
    [categories, allAssets],
  );
  const activeFilter = filterOptions.some((o) => o.name === filter) ? filter : "all";
  const visibleAssets = useMemo(
    () =>
      activeFilter === "all" ? allAssets : allAssets.filter((a) => a.category === activeFilter),
    [allAssets, activeFilter],
  );
  const visibleTotals = useMemo(() => {
    const cost = visibleAssets.reduce((s, a) => s + a.cost, 0);
    const value = visibleAssets.reduce((s, a) => s + a.value, 0);
    return { cost, value, pl: value - cost };
  }, [visibleAssets]);

  const slices = useMemo(() => {
    const byCat = new Map<string, number>();
    allAssets.forEach((a) => byCat.set(a.category, (byCat.get(a.category) ?? 0) + a.value));
    return Array.from(byCat, ([label, value]) => ({ label, value }))
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value)
      .map((s, i) => ({ ...s, color: CHART_COLORS[i % CHART_COLORS.length] }));
  }, [allAssets]);

  const openForm = (a: Asset | "new") => {
    setEditing(a);
    setForm(
      a === "new"
        ? { ...emptyForm, category: categories[0] ?? "" }
        : {
            name: a.name,
            category: a.category,
            cost: String(a.cost),
            value: String(a.value),
            note: a.note,
            priceSource: a.priceSource ?? "",
            symbol: a.symbol ?? "",
            quantity: a.quantity !== undefined ? String(a.quantity) : "",
          },
    );
  };

  const addCategory = () => {
    const name = newCategory.trim();
    if (!name) return;
    if (categories.includes(name)) {
      showToast("Danh mục này có rồi!", "error");
      return;
    }
    setCategories((prev) => [...prev, name]);
    setForm((f) => ({ ...f, category: name }));
    setNewCategory("");
  };

  const removeCategory = (name: string) => {
    if (assets.some((a) => a.category === name)) {
      showToast("Danh mục đang có tài sản, không xóa được", "error");
      return;
    }
    setCategories((prev) => prev.filter((c) => c !== name));
  };

  const save = () => {
    const cost = Number(form.cost);
    const value = Number(form.value);
    if (!form.name.trim() || !form.category || isNaN(cost) || isNaN(value) || cost < 0 || value < 0) {
      showToast("Điền đủ tên, danh mục và số tiền hợp lệ", "error");
      return;
    }
    const priceSource = (form.priceSource || undefined) as Asset["priceSource"];
    const quantity = Number(form.quantity);
    if (priceSource && (!form.symbol.trim() || !(quantity > 0))) {
      showToast("Cập nhật giá tự động cần mã và số lượng > 0", "error");
      return;
    }
    const data: Omit<Asset, "id"> = {
      name: form.name.trim(),
      category: form.category,
      cost,
      value,
      note: form.note.trim(),
      priceSource,
      symbol: priceSource ? form.symbol.trim().toUpperCase() : undefined,
      quantity: priceSource ? quantity : undefined,
    };
    if (editing === "new") {
      setAssets((prev) => [...prev, { id: `a${Date.now()}`, ...data }]);
    } else if (editing) {
      setAssets((prev) => prev.map((a) => (a.id === editing.id ? { ...a, ...data } : a)));
    }
    setEditing(null);
    showToast("Đã lưu tài sản");
  };

  const plClass = (n: number) => (n > 0 ? "pl-up" : n < 0 ? "pl-down" : "");
  const plText = (pl: number, cost: number) =>
    `${pl > 0 ? "+" : ""}${fmt(pl)}${cost > 0 ? ` (${pl > 0 ? "+" : ""}${((pl / cost) * 100).toFixed(1)}%)` : ""}`;

  return (
    <div className="asset-page">
      <div className="asset-summary">
        <div className="asset-sum-card">
          <span>Tổng giá trị</span>
          <strong>{fmt(totals.value)}</strong>
          {receivableRows.length > 0 && (
            <small className="asset-sum-sub">
              Gồm phải thu {fmt(receivableRows.reduce((s, a) => s + a.value, 0))}
            </small>
          )}
        </div>
        <div className="asset-sum-card">
          <span>Tổng vốn</span>
          <strong>{fmt(totals.cost)}</strong>
        </div>
        <div className="asset-sum-card">
          <span>Lãi / Lỗ</span>
          <strong className={plClass(totals.pl)}>{plText(totals.pl, totals.cost)}</strong>
        </div>
      </div>

      <div className="asset-panel">
        <h3 className="asset-panel-title">Phân chia tài sản hiện tại</h3>
        {slices.length ? (
          <DonutChart slices={slices} />
        ) : (
          <p className="table-empty-text">Chưa có tài sản nào để vẽ biểu đồ.</p>
        )}
      </div>

      <div className="asset-panel">
        <div className="asset-panel-head">
          <div>
            <h3 className="asset-panel-title">Tài sản & khoản đầu tư</h3>
            <div className="asset-sync">
              {!snapshot
                ? "Đang lấy giá Binance & chứng khoán…"
                : `Giá cập nhật lúc ${new Date(snapshot.at).toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}${snapshot.usdVnd ? ` · 1 USDT ≈ ${fmt(snapshot.usdVnd)}` : ""}`}
              {snapshot && snapshot.errors.length > 0 && (
                <span className="pl-down"> · Lỗi: {snapshot.errors.join(", ")} (giữ số cũ)</span>
              )}
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => openForm("new")}>
            + Thêm
          </button>
        </div>
        {filterOptions.length > 1 && (
          <div className="asset-filter" role="tablist" aria-label="Lọc theo danh mục">
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === "all"}
              className={`asset-filter-chip${activeFilter === "all" ? " active" : ""}`}
              onClick={() => setFilter("all")}
            >
              Tất cả <span>{allAssets.length}</span>
            </button>
            {filterOptions.map((o) => (
              <button
                key={o.name}
                type="button"
                role="tab"
                aria-selected={activeFilter === o.name}
                className={`asset-filter-chip${activeFilter === o.name ? " active" : ""}`}
                onClick={() => setFilter(o.name)}
              >
                {o.name} <span>{o.count}</span>
              </button>
            ))}
          </div>
        )}
        {allAssets.length === 0 ? (
          <p className="table-empty-text">Chưa có khoản nào.</p>
        ) : (
          <div className="asset-table-wrap">
            <table className="asset-table">
              <thead>
                <tr>
                  <th>Tên</th>
                  <th>Danh mục</th>
                  <th className="num">Vốn</th>
                  <th className="num">Hiện tại</th>
                  <th className="num">Lãi / Lỗ</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleAssets.map((a) => (
                  <tr key={a.id}>
                    <td className="asset-td-name">
                      {a.name}
                      {a.priceSource && a.quantity !== undefined && (
                        <div className="asset-note asset-price">
                          {fmtQty(a.quantity)} × {fmtPrice(a) || "chưa có giá"}
                        </div>
                      )}
                      {a.note && <div className="asset-note">{a.note}</div>}
                    </td>
                    <td className="asset-td-cat">{a.category}</td>
                    <td className="num asset-td-cost" data-label="Vốn">
                      {fmt(a.cost)}
                    </td>
                    <td className="num asset-td-value" data-label="Hiện tại">
                      {fmt(a.value)}
                    </td>
                    <td
                      className={`num asset-td-pl ${plClass(a.value - a.cost)}`}
                      data-label="Lãi / Lỗ"
                    >
                      {plText(a.value - a.cost, a.cost)}
                    </td>
                    <td className="asset-actions">
                      {isReceivableRow(a) ? (
                        <button
                          className="btn-icon"
                          title="Xem ở tab Dư Nợ"
                          onClick={() => navigate("/debts")}
                        >
                          ↗
                        </button>
                      ) : (
                        <>
                          <button className="btn-icon" title="Sửa" onClick={() => openForm(a)}>
                            ✏️
                          </button>
                          <button
                            className="btn-icon danger"
                            title="Xóa"
                            onClick={() => setDeleting(a)}
                          >
                            🗑️
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              {activeFilter !== "all" && (
                <tfoot>
                  <tr>
                    <td colSpan={2}>Tổng {activeFilter}</td>
                    <td className="num" data-label={`Vốn ${activeFilter}`}>
                      {fmt(visibleTotals.cost)}
                    </td>
                    <td className="num" data-label="Hiện tại">
                      {fmt(visibleTotals.value)}
                    </td>
                    <td className={`num ${plClass(visibleTotals.pl)}`} data-label="Lãi / Lỗ">
                      {plText(visibleTotals.pl, visibleTotals.cost)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>

      <Modal
        open={editing !== null}
        title={editing === "new" ? "Thêm tài sản" : "Sửa tài sản"}
        onClose={() => setEditing(null)}
      >
        <div className="form-stack">
          <div className="mform-group">
            <label className="mform-label">Tên</label>
            <input
              className="mform-input"
              value={form.name}
              placeholder="vd: Cổ phiếu VNM"
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="mform-group">
            <label className="mform-label">Danh mục tài khoản</label>
            <select
              className="mform-select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="asset-cat-add">
              <input
                className="mform-input"
                value={newCategory}
                placeholder="Thêm danh mục mới"
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addCategory()}
              />
              <button className="btn btn-ghost" type="button" onClick={addCategory}>
                Thêm
              </button>
            </div>
            <div className="asset-cat-chips">
              {categories.map((c) => (
                <span key={c} className="asset-chip">
                  {c}
                  <button type="button" title="Xóa danh mục" onClick={() => removeCategory(c)}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
          <div className="asset-row2">
            <div className="mform-group">
              <label className="mform-label">Vốn bỏ ra (VNĐ)</label>
              <input
                className="mform-input"
                type="number"
                min="0"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
              />
            </div>
            <div className="mform-group">
              <label className="mform-label">Giá trị hiện tại (VNĐ)</label>
              <input
                className="mform-input"
                type="number"
                min="0"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
              />
            </div>
          </div>
          <div className="mform-group">
            <label className="mform-label">Cập nhật giá tự động khi F5</label>
            <select
              className="mform-select"
              value={form.priceSource}
              onChange={(e) => setForm({ ...form, priceSource: e.target.value })}
            >
              <option value="">Không — nhập tay</option>
              <option value="binance">Crypto (giá Binance theo USDT)</option>
              <option value="vnstock">Chứng khoán VN (bảng giá VPS)</option>
            </select>
          </div>
          {form.priceSource && (
            <div className="asset-row2">
              <div className="mform-group">
                <label className="mform-label">Mã</label>
                <input
                  className="mform-input"
                  value={form.symbol}
                  placeholder={form.priceSource === "binance" ? "vd: SOL" : "vd: SHB"}
                  onChange={(e) => setForm({ ...form, symbol: e.target.value })}
                />
              </div>
              <div className="mform-group">
                <label className="mform-label">Số lượng</label>
                <input
                  className="mform-input"
                  type="number"
                  min="0"
                  step="any"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
            </div>
          )}
          <div className="mform-group">
            <label className="mform-label">Ghi chú</label>
            <input
              className="mform-input"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <button className="btn btn-ghost" onClick={() => setEditing(null)}>
              Hủy
            </button>
            <button className="btn btn-primary" onClick={save}>
              Lưu
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        message={`Xóa "${deleting?.name}"?`}
        confirmLabel="Xóa"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          setAssets((prev) => prev.filter((a) => a.id !== deleting?.id));
          setDeleting(null);
        }}
      />
    </div>
  );
};

export default AssetManagement;
