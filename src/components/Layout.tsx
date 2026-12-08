import React, { useState, useCallback, useEffect } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import TrollModal from "./TrollModal";
import ChangeNameModal from "./ChangeNameModal";
import { syncPricesOnce } from "../utils/priceSync";
import "./Layout.css";

const avatarColors = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#10b981",
  "#f59e0b",
  "#3b82f6",
];
const getColor = (name: string) =>
  avatarColors[name.charCodeAt(0) % avatarColors.length];

const routeMeta: Record<string, { title: string; sub: string }> = {
  "/dashboard": {
    title: "Tổng Quan",
    sub: "Xem tổng quan tình hình tài chính",
  },
  "/debts": { title: "Dư Nợ", sub: "Chi tiết các khoản nè!" },
  "/expenses": { title: "Chi Tiêu", sub: "Bạn mua gì cho tui thì viết vô đây" },
  "/liabilities": { title: "Nợ & Chi Cố Định", sub: "Nợ hiện tại và các khoản chi cố định hàng tháng" },
  "/assets": { title: "Tài Sản", sub: "Danh mục tài khoản, lãi lỗ và phân bổ tài sản" },
};

const Layout: React.FC = () => {
  const { currentUser, logout, isAdmin, updateUserName } = useAuth();

  // Lấy giá coin / chứng khoán 1 lần mỗi lần tải trang (F5), chỉ cho admin
  const admin = isAdmin();
  useEffect(() => {
    if (admin) syncPricesOnce();
  }, [admin]);
  const { loading, reload } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showChangeNameModal, setShowChangeNameModal] = useState(false);

  const handleChangeName = useCallback(
    async (newName: string) => {
      await updateUserName(newName);
      showToast(`OK! Hiếu ghi nhận tên bạn là ${newName}`);
    },
    [updateUserName, showToast],
  );

  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  const close = () => setSidebarOpen(false);

  const handleReload = async () => {
    setRefreshing(true);
    await reload().catch(() => {});
    setRefreshing(false);
  };

  const meta = routeMeta[location.pathname] ?? {
    title: "Mấy con vợ Nợ",
    sub: "",
  };

  return (
    <div className="shell">
      {/* Overlay for mobile */}
      <div
        className={`sidebar-overlay${sidebarOpen ? "" : " hidden"}`}
        onClick={close}
      />

      {/* Sidebar */}
      <aside className={`sidebar${sidebarOpen ? " open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <div>
            <div className="brand-name">Cục Quản Lý Con Nợ Hiếu</div>
            <div className="brand-sub">Debt Manager</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-title">Menu chính</div>

          <NavLink
            to="/dashboard"
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
            onClick={close}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
            </svg>
            Tổng Quan
          </NavLink>

          <NavLink
            to="/debts"
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
            onClick={close}
          >
            <svg
              width="18"
              height="18"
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
            Dư Nợ
          </NavLink>

          <NavLink
            to="/expenses"
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
            onClick={close}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            Chi Tiêu
          </NavLink>

          {isAdmin() && (
            <NavLink
              to="/assets"
              className={({ isActive }) =>
                `nav-item${isActive ? " active" : ""}`
              }
              onClick={close}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
                <path d="M22 12A10 10 0 0 0 12 2v10z" />
              </svg>
              Tài Sản
            </NavLink>
          )}

          {isAdmin() && (
            <NavLink
              to="/liabilities"
              className={({ isActive }) =>
                `nav-item${isActive ? " active" : ""}`
              }
              onClick={close}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              Nợ & Chi Cố Định
            </NavLink>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div
              className="user-avatar"
              style={{ background: getColor(currentUser?.name ?? "U") }}
            >
              {currentUser?.avatar ?? "?"}
            </div>
            <div className="user-info">
              <div className="user-name">{currentUser?.name}</div>
              <div className="user-role">
                {currentUser?.role === "admin"
                  ? "👑 Quản trị viên"
                  : "👤 Người dùng"}
              </div>
            </div>
            <button
              className="logout-btn"
              onClick={handleLogout}
              title="Đăng xuất"
            >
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
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="main-area">
        <header className="top-header">
          <button
            className="menu-toggle"
            onClick={() => setSidebarOpen((v) => !v)}
          >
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
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="header-title">
            <h2>{meta.title}</h2>
            {meta.sub && <p>{meta.sub}</p>}
          </div>
          <span
            className={`header-badge ${isAdmin() ? "badge-admin" : "badge-user"}`}
          >
            {isAdmin() ? (
              `👑 ${currentUser?.username}`
            ) : (
              <button
                className="user-icon-btn"
                onClick={() => setShowChangeNameModal(true)}
                title="Đổi tên hiển thị"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </button>
            )}
          </span>
          <button
            onClick={handleReload}
            disabled={refreshing || loading}
            title="Làm mới dữ liệu"
            style={{
              background: "none",
              border: "1.5px solid var(--border)",
              borderRadius: 8,
              padding: "6px 10px",
              cursor: "pointer",
              color: "var(--text-secondary)",
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: ".82rem",
              fontWeight: 600,
              opacity: refreshing || loading ? 0.5 : 1,
              transition: "all .15s",
            }}
          >
            <span
              style={{
                display: "inline-block",
                animation:
                  refreshing || loading ? "spin .7s linear infinite" : "none",
              }}
            >
              🔄
            </span>
            <span style={{ display: "none" }} className="refresh-label">
              Làm mới
            </span>
          </button>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>

      {/* Troll modal — auto shows after user login */}
      <TrollModal />

      {/* Change name modal for user */}
      {!isAdmin() && (
        <ChangeNameModal
          isOpen={showChangeNameModal}
          onClose={() => setShowChangeNameModal(false)}
          currentName={currentUser?.name ?? ""}
          onSave={handleChangeName}
        />
      )}
    </div>
  );
};

export default Layout;
