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
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div className="modal-card">
        <h2 id="confirm-modal-title" className="modal-title">
          {title}
        </h2>
        <p className="modal-message">{message}</p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn-secondary"
            disabled={loading}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn-danger"
            disabled={loading}
            onClick={onConfirm}
          >
          </button>
        </div>
      </div>
    </div>
  );
}
