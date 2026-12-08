import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck2,
  CalendarClock,
  CalendarPlus,
  CalendarX,
  CheckCircle2,
  Clock,
  Search,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AppointmentCard from '../components/AppointmentCard';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { CardSkeletonGrid, EmptyState, ErrorState } from '../components/Feedback';
import { STATUSES, formatDate, formatTimeSlot } from '../utils/helpers';

export default function MyAppointmentsPage() {
  const { user, token, logout } = useAuth();
  const showToast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');
  const [toCancel, setToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api('/appointments/my', { token });
        setAppointments(data.appointments);
        setError('');
      } catch (err) {
        // logout() clears the token, so ProtectedRoute redirects to "/".
        if (err.status === 401) logout();
        else setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  // Derived stats from actual API data
  const totalCount = appointments.length;
  const upcomingList = appointments.filter((a) => ['booked', 'checked-in', 'in-consultation'].includes(a.status));
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;
  const nextAppointment = upcomingList[upcomingList.length - 1] || upcomingList[0] || null;

  // Client-side filters combine on the already-fetched array; no new API request.
  const q = search.trim().toLowerCase();
  const visible = appointments.filter((a) => {
    const matchesStatus = status === 'All' || a.status === status;
    const matchesType = type === 'All' || a.visitType === type;
    const matchesQuery =
      !q ||
      a.appointmentNo?.toLowerCase().includes(q) ||
      a.doctorId?.name?.toLowerCase().includes(q) ||
      a.doctorId?.specialization?.toLowerCase().includes(q);
    return matchesStatus && matchesType && matchesQuery;
  });

  const handleCancel = (appointmentNo) =>
    setToCancel(appointments.find((a) => a.appointmentNo === appointmentNo));

  const confirmCancel = async () => {
    setCancelling(true);
    try {
      const { appointment } = await api(`/appointments/${toCancel._id}/cancel`, { method: 'PATCH', token });
      // Replace only this item with the server's copy (no re-fetch).
      setAppointments((list) => list.map((a) => (a._id === appointment._id ? appointment : a)));
      showToast('Appointment cancelled');
    } catch (err) {
      if (err.status === 401) logout();
      else showToast(err.message, 'error');
    } finally {
      setCancelling(false);
      setToCancel(null);
    }
  };

  const renderBody = () => {
    if (loading) return <CardSkeletonGrid count={6} />;
    if (error) return <ErrorState message={error} />;
    if (!visible.length) {
      return (
        <EmptyState
          icon={CalendarX}
          title={appointments.length ? 'No appointments match these filters' : 'No appointments yet'}
          description={
            appointments.length
              ? 'Try clearing your search or changing the status and visit-type filters.'
              : 'Book your first consultation with one of our clinic specialists.'
          }
        >
          {appointments.length ? (
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setSearch('');
                setStatus('All');
                setType('All');
              }}
            >
              Reset filters
            </button>
          ) : (
            <Link to="/book" className="btn primary">
              <CalendarPlus size={16} />
              Book your first visit
            </Link>
          )}
        </EmptyState>
      );
    }
    return (
      <div className="appointments-grid">
        {visible.map((a) => (
          <AppointmentCard
            key={a._id}
            appointmentNo={a.appointmentNo}
            doctorName={a.doctorId?.name ?? 'Unknown doctor'}
            date={a.date}
            timeSlot={a.timeSlot}
            visitType={a.visitType}
            status={a.status}
            fee={a.fee}
            onCancel={handleCancel}
          />
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name || 'Patient'}</h1>
          <p className="muted">Track your upcoming visits, consultation history, and bookings in one place.</p>
        </div>
        <Link to="/book" className="btn primary">
          <CalendarPlus size={17} />
          Book new appointment
        </Link>
      </div>

      <section className="stats-grid" aria-label="Appointment statistics">
        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Appointments</div>
            <div className="stat-value">{totalCount}</div>
          </div>
          <span className="stat-icon teal"><CalendarCheck2 size={20} /></span>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Upcoming Active</div>
            <div className="stat-value">{upcomingList.length}</div>
          </div>
          <span className="stat-icon blue"><CalendarClock size={20} /></span>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Completed</div>
            <div className="stat-value">{completedCount}</div>
          </div>
          <span className="stat-icon emerald"><CheckCircle2 size={20} /></span>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Cancelled</div>
            <div className="stat-value">{cancelledCount}</div>
          </div>
          <span className="stat-icon slate"><XCircle size={20} /></span>
        </div>
      </section>

      {!loading && !error && (
        <section className="overview-banner">
          <div className="card next-visit-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <span className="muted" style={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.74rem', letterSpacing: '0.06em' }}>
                Upcoming Overview
              </span>
              {nextAppointment && <StatusBadge status={nextAppointment.status} />}
            </div>
            {nextAppointment ? (
              <>
                <div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: 4 }}>
                    {nextAppointment.doctorId?.name ?? 'Specialist'}
                  </h3>
                  <span className="muted">{nextAppointment.doctorId?.specialization || 'Clinic Visit'}</span>
                </div>
                <div className="next-visit-meta">
                  <span><CalendarClock size={15} /> {formatDate(nextAppointment.date)}</span>
                  <span><Clock size={15} /> {formatTimeSlot(nextAppointment.timeSlot)}</span>
                  <span><Stethoscope size={15} /> {nextAppointment.visitType}</span>
                  <span className="mono">{nextAppointment.appointmentNo}</span>
                </div>
              </>
            ) : (
              <div>
                <h3>No active upcoming visits</h3>
                <p className="muted" style={{ margin: '4px 0 0' }}>
                  You have no scheduled appointments right now. Book a slot whenever you are ready.
                </p>
              </div>
            )}
          </div>

          <div className="card quick-action-card">
            <div>
              <h3 style={{ marginBottom: 6 }}>Need to see a specialist?</h3>
              <p className="muted" style={{ margin: 0 }}>
                Book an in-person clinic visit or save 20% with a video consultation.
              </p>
            </div>
            <div>
              <Link to="/book" className="btn primary">
                <CalendarPlus size={16} />
                Quick Book Slot
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="card filter-bar">
        <div className="input-wrap filter-search">
          <span className="input-icon"><Search size={16} /></span>
          <input
            type="search"
            className="input has-icon"
            placeholder="Search by appointment no. or doctor…"
            aria-label="Search appointments"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="input filter-select"
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {['All', ...STATUSES].map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'Status: All' : s}
            </option>
          ))}
        </select>

        <select
          className="input filter-select"
          aria-label="Filter by visit type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          {['All', 'in-person', 'video'].map((t) => (
            <option key={t} value={t}>
              {t === 'All' ? 'Visit type: All' : t}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h2>Recent & Scheduled Appointments</h2>
        <span className="muted">Showing {visible.length} of {appointments.length}</span>
      </div>

      {renderBody()}

      {toCancel && (
        <ConfirmDialog
          title="Cancel appointment?"
          confirmText="Cancel appointment"
          busy={cancelling}
          message={`Appointment ${toCancel.appointmentNo} on ${formatDate(toCancel.date)} at ${formatTimeSlot(toCancel.timeSlot)} will be cancelled and the slot will be released.`}
          onConfirm={confirmCancel}
          onClose={() => setToCancel(null)}
        />
      )}
    </>
  );
}
