import React from "react";
import Modal from "./Modal";
import "./ConfirmDialog.css";

interface Props {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<Props> = ({
  open,
  title = "Xác nhận",
  message,
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) => (
  <Modal
    open={open}
    title={title}
    onClose={loading ? undefined : onCancel}
    size="sm"
  >
    <p className="confirm-msg">{message}</p>
    <div className="confirm-actions">
      <button className="btn btn-ghost" onClick={onCancel} disabled={loading}>
        {cancelLabel}
      </button>
      <button
        className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
        onClick={onConfirm}
        disabled={loading}
      >
        {loading ? (
          <span
            className="spinner"
            style={{
              borderColor: "rgba(255,255,255,.35)",
              borderTopColor: "#fff",
              width: 15,
              height: 15,
            }}
          />
        ) : (
          confirmLabel
        )}
      </button>
    </div>
  </Modal>
);

export default ConfirmDialog;
