export default function ConfirmModal({
  open,
  title = 'Xác nhận xoá',
  message,
  confirmLabel = 'Xoá',
  cancelLabel = 'Huỷ',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop">
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        data-testid="confirm-dialog"
      >
        <h2 id="confirm-modal-title" className="modal-title">
          {title}
        </h2>
        <p className="modal-message">{message}</p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn-secondary"
            data-testid="confirm-no"
            disabled={loading}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn-danger"
            data-testid="confirm-yes"
            disabled={loading}
            onClick={onConfirm}
          >
            {loading ? 'Đang xoá...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
