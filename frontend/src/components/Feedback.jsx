import { CircleAlert, LoaderCircle } from 'lucide-react';

export const Loader = ({ text = 'Loading…' }) => (
  <div className="state" role="status">
    <LoaderCircle className="spin" size={28} />
    <p style={{ margin: 0 }}>{text}</p>
  </div>
);

export const ErrorState = ({ message }) => (
  <div className="state error card" role="alert">
    <CircleAlert size={28} />
    <p style={{ margin: 0 }}>{message}</p>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, children }) => (
  <div className="state card">
    <Icon size={32} />
    <h3>{title}</h3>
    {description && <p className="muted" style={{ margin: 0, maxWidth: 360 }}>{description}</p>}
    {children}
  </div>
);

export const CardSkeletonGrid = ({ count = 6 }) => (
  <div className="appointments-grid" aria-label="Loading appointments">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="card" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div className="skeleton" style={{ width: 120, height: 18 }} />
          <div className="skeleton" style={{ width: 72, height: 22, borderRadius: 999 }} />
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div className="skeleton" style={{ width: 38, height: 38 }} />
          <div style={{ flex: 1, display: 'grid', gap: 6 }}>
            <div className="skeleton" style={{ width: '65%', height: 16 }} />
            <div className="skeleton" style={{ width: '45%', height: 12 }} />
          </div>
        </div>
        <div className="skeleton" style={{ width: '100%', height: 64 }} />
      </div>
    ))}
  </div>
);
