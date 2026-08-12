import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import usersData from "../data/users.json";
import { User } from "../types";
import "./Dashboard.css";

// Try to import QR image — falls back gracefully if file doesn't exist yet
let qrImage: string | undefined;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  qrImage = require("../assets/qr.jpg");
} catch {
  qrImage = undefined;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    n,
  );

// ── Payment section ────────────────────────────────────────────────────────
const STK = "0387310977";

const PaymentSection: React.FC = () => {
  const [tab, setTab] = useState<"qr" | "info">("qr");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(STK);
    } catch {
      // fallback for older browsers
      const el = document.createElement("textarea");
      el.value = STK;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="payment-card">
      <div className="payment-header">
        <h3 className="payment-title">💳 Donate vô đây cho b</h3>
        <div className="payment-tabs">
          <button
            className={`payment-tab${tab === "qr" ? " active" : ""}`}
            onClick={() => setTab("qr")}
          >
            📷 QR Code
          </button>
          <button
            className={`payment-tab${tab === "info" ? " active" : ""}`}
            onClick={() => setTab("info")}
          >
            🔢 Số tài khoản
          </button>
        </div>
      </div>

      {tab === "qr" ? (
        <div className="payment-qr-wrap">
          {qrImage ? (
            <img
              src={qrImage}
              alt="QR chuyển khoản MB Bank"
              className="payment-qr-img"
            />
          ) : (
            <div className="payment-qr-placeholder">
              <div className="pqp-icon">📷</div>
              <p className="pqp-text">Chưa có ảnh QR</p>
              <p className="pqp-hint">
                Copy file ảnh QR vào
                <br />
                <code>src/assets/qr.png</code>
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="payment-info-wrap">
          <div className="payment-bank-logo">🏦</div>
          <div className="payment-bank-name">Ngân hàng MB (MBBank)</div>
          <div className="payment-holder">NGUYỄN DOÃN HIẾU</div>

          <div className="payment-stk-row">
            <div className="payment-stk-label">Số tài khoản</div>
            <div className="payment-stk-value">
              <span className="payment-stk-number">{STK}</span>
              <button
                className={`payment-copy-btn${copied ? " copied" : ""}`}
                onClick={handleCopy}
                title="Copy STK"
              >
                {copied ? (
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
                    Đã copy!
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
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    Copy STK
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      <p className="payment-note">
        Có chuyển tiền thì báo b 1 câu để b xoá,khồng thì b xin x2
      </p>
    </div>
  );
};

const Dashboard: React.FC = () => {
  const { currentUser, isAdmin } = useAuth();
  const {
    getAllDebts,
    getAllExpenses,
    getDebtsByUser,
    getExpensesByUser,
    loading,
  } = useData();
  const navigate = useNavigate();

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
  const users = usersData as User[];
  const myDebts = isAdmin() ? getAllDebts() : getDebtsByUser(currentUser!.id);
  const myExpenses = isAdmin()
    ? getAllExpenses()
    : getExpensesByUser(currentUser!.id);

  const totalDebt = myDebts.reduce((s, d) => s + d.amount, 0);
  const totalExpense = myExpenses.reduce((s, e) => s + e.amount, 0);
  const remaining = totalDebt - totalExpense;

  return (
    <div className="dashboard">
      {/* Greeting */}
      <div>
        <h1
          style={{
            fontSize: "1.35rem",
            fontWeight: 700,
            color: "var(--text-primary)",
            marginBottom: 4,
          }}
        >
          Xin chào, {currentUser?.name} 👋
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: ".9rem" }}>
          {isAdmin()
            ? "Bạn đang xem tổng quan toàn hệ thống"
            : "Cái giá phải trả đây nhé!!"}
        </p>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        {/* Tổng dư nợ → /debts */}
        <div
          className="stat-card stat-card-link"
          onClick={() => navigate("/debts")}
        >
          <div className="stat-icon purple">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-label">Tổng dư nợ</div>
            <div className="stat-value">{fmt(totalDebt)}</div>
          </div>
          <span className="stat-arrow">›</span>
        </div>

        {/* Đã chi tiêu → /expenses */}
        <div
          className="stat-card stat-card-link"
          onClick={() => navigate("/expenses")}
        >
          <div className="stat-icon green">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <path d="M12 22V7m0 0a2 2 0 0 0-2-2H6a2 2 0 0 0 0 4h4m2-4a2 2 0 0 1 2-2h4a2 2 0 0 1 0 4h-4" />
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-label">Đã chi tiêu</div>
            <div className="stat-value">{fmt(totalExpense)}</div>
          </div>
          <span className="stat-arrow">›</span>
        </div>

        {/* Còn lại → /debts */}
        <div
          className="stat-card stat-card-link"
          onClick={() => navigate("/debts")}
        >
          <div className={`stat-icon ${remaining > 0 ? "red" : "green"}`}>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="16" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-label">Còn lại cần trả</div>
            <div
              className="stat-value"
              style={{
                color: remaining > 0 ? "var(--danger)" : "var(--success)",
              }}
            >
              {fmt(remaining)}
            </div>
          </div>
          <span className="stat-arrow">›</span>
        </div>

        {/* Số khoản nợ → /debts */}
        <div
          className="stat-card stat-card-link"
          onClick={() => navigate("/debts")}
        >
          <div className="stat-icon yellow">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-label">Số khoản nợ</div>
            <div className="stat-value">{myDebts.length} khoản</div>
          </div>
          <span className="stat-arrow">›</span>
        </div>
      </div>

      {/* Payment section — replaces recent lists */}
      <PaymentSection />
    </div>
  );
};

export default Dashboard;
