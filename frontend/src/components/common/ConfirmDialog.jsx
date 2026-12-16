export default function ConfirmDialog({ open, title = "Are you sure?", message, onCancel, onConfirm, busy = false, confirmText = "Delete", tone = "danger" }) {
  if (!open) return null;
  return <div className="modal-backdrop" role="presentation">
    <div className="modal-card" role="dialog" aria-modal="true">
      <div className="modal-icon">!</div>
      <h3>{title}</h3>
      <p>{message || "This action cannot be undone."}</p>
      <div className="modal-actions">
        <button className="btn btn-light" onClick={onCancel} disabled={busy}>Cancel</button>
        <button className={`btn ${tone === "danger" ? "btn-danger" : "btn-primary"}`} onClick={onConfirm} disabled={busy}>{busy ? "Please wait..." : confirmText}</button>
      </div>
    </div>
  </div>;
}
