import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./TrollModal.css";

// ── Troll content per username ─────────────────────────────────────────────
interface TrollContent {
  emoji: string;
  title: string;
  lines: string[];
  btnText: string;
  accent: string;
  bg: string;
}

const TROLL_MAP: Record<string, TrollContent> = {
  anhthu: {
    emoji: "🐷",
    title: "Chào mừng con nợ số 1! 🎉",
    lines: [
      "🕐 Hệ thống ghi nhận: Anh Thư vừa mở app lúc {time}",
      "👀 Hiếu đang theo dõi từng đồng của bạn đó.",
      "💸 Số nợ hôm nay: vẫn nhiều vãi chưa trả...",
      "📌 Trả nợ rồi mới được ăn xiên bẩn tiếp nha bestie!",
    ],
    btnText: "Tui biết rồi, cho tui vào đi 😭",
    accent: "#f59e0b",
    bg: "#fffbeb",
  },
  nganne: {
    emoji: "🧋",
    title: "Ủa Ngân? Vào đây làm gì vậy bạn ơi 👀",
    lines: [
      "🕐 Hệ thống cảnh báo lúc {time}",
      "🤡 Tiền nợ k tự mất đi nó chuyển từ khoản này sang khoản khác",
      "💀 Spoiler: Không. Nợ vẫn còn nguyên. Thậm chí còn nhiều hơn.",
    ],
    btnText: "Huhu tui vô xem thôi mà 🥹",
    accent: "#8b5cf6",
    bg: "#f5f3ff",
  },
};

const CONFETTI_COLORS = [
  "#f59e0b",
  "#6366f1",
  "#ec4899",
  "#10b981",
  "#ef4444",
  "#3b82f6",
];

// ── Component ──────────────────────────────────────────────────────────────
const TrollModal: React.FC = () => {
  const { currentUser } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Check flag set by Login before navigation
    const pending = sessionStorage.getItem("troll_pending");
    if (pending && currentUser?.username === pending) {
      // Small delay so Dashboard renders first, THEN modal pops
      const t = setTimeout(() => {
        setOpen(true);
        sessionStorage.removeItem("troll_pending");
      }, 400);
      return () => clearTimeout(t);
    }
  }, [currentUser]);

  if (!open || !currentUser) return null;

  const content = TROLL_MAP[currentUser.username];
  if (!content) return null;

  const now = new Date().toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="troll-backdrop" onClick={() => setOpen(false)}>
      <div
        className="troll-box"
        style={
          {
            "--troll-accent": content.accent,
            "--troll-bg": content.bg,
          } as React.CSSProperties
        }
        onClick={(e) => e.stopPropagation()}
      >
        {/* Falling confetti */}
        {Array.from({ length: 14 }).map((_, i) => (
          <span
            key={i}
            className="troll-confetti"
            style={{
              left: `${(i * 7 + 3) % 95}%`,
              animationDelay: `${(i * 0.18).toFixed(2)}s`,
              background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              width: i % 3 === 0 ? "10px" : "7px",
              height: i % 3 === 0 ? "10px" : "7px",
              borderRadius: i % 2 === 0 ? "50%" : "2px",
            }}
          />
        ))}

        {/* Close ×  */}
        <button
          className="troll-close"
          onClick={() => setOpen(false)}
          aria-label="Đóng"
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
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Header */}
        <div className="troll-header">
          <span className="troll-emoji">{content.emoji}</span>
          <h2 className="troll-title">{content.title}</h2>
        </div>

        {/* Lines */}
        <div className="troll-lines">
          {content.lines.map((line, i) => (
            <p key={i} className="troll-line">
              {line.replace("{time}", now)}
            </p>
          ))}
        </div>

        {/* Footer */}
        <div className="troll-footer">
          <p className="troll-stamp">
            — Hiếu Credit™ không chịu trách nhiệm về cảm xúc của mày —
          </p>
          <button className="troll-btn" onClick={() => setOpen(false)}>
            {content.btnText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TrollModal;
