// src/components/Modal.jsx
// Reusable modal wrapper used by admin pages for dialogs and forms.

export default function Modal({ title, children, onClose, width = 520 }) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal admin-modal" style={{ width }}>
        <div className="modal-header">
          <div className="modal-title">{title}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
