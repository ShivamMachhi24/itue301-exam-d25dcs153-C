import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({ title, message, confirmText, busy, onConfirm, onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="card dialog" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <span className="stat-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', width: 36, height: 36 }}>
            <AlertTriangle size={18} />
          </span>
          <h3>{title}</h3>
        </div>
        <p className="muted" style={{ margin: 0 }}>{message}</p>
        <div className="dialog-actions">
          <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>Keep appointment</button>
          <button type="button" className="btn danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Cancelling…' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
