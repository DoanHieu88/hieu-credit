import React, { useState, useEffect } from "react";
import "./ChangeNameModal.css";

interface ChangeNameModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentName: string;
  onSave: (newName: string) => Promise<void>;
}

const ChangeNameModal: React.FC<ChangeNameModalProps> = ({
  isOpen,
  onClose,
  currentName,
  onSave,
}) => {
  const [name, setName] = useState(currentName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(currentName);
      setError(null);
    }
  }, [isOpen, currentName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();

    if (!trimmed) {
      setError("Tên không được để trống");
      return;
    }

    if (trimmed.length < 2) {
      setError("Tên phải có ít nhất 2 ký tự");
      return;
    }

    if (trimmed === currentName) {
      onClose();
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await onSave(trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="change-name-overlay" onClick={onClose}>
      <div className="change-name-modal" onClick={(e) => e.stopPropagation()}>
        <div className="change-name-header">
          <h3>Cho xin cái tên mới !!!</h3>
          <button className="change-name-close" onClick={onClose}>
            <svg
              width="20"
              height="20"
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

        <form onSubmit={handleSubmit}>
          <div className="change-name-body">
            <label className="change-name-label">
              Tên bạn là gì !?
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên mới vô đây..."
                className="change-name-input"
                autoFocus
                maxLength={50}
              />
            </label>
            {error && <p className="change-name-error">{error}</p>}
          </div>

          <div className="change-name-footer">
            <button
              type="button"
              className="change-name-btn cancel"
              onClick={onClose}
              disabled={saving}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="change-name-btn save"
              disabled={saving}
            >
              {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangeNameModal;
