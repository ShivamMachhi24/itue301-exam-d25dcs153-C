import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileHeart,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { ErrorState, Loader } from '../components/Feedback';
import { formatDate, formatTimeSlot } from '../utils/helpers';

export default function DashboardPage() {
  const { user, token, logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [healthRecord, setHealthRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/appointments/my', { token }), api('/profile', { token })])
      .then(([apptData, profileData]) => {
        setAppointments(apptData.appointments || []);
        setHealthRecord(profileData.healthRecord || null);
      })
      .catch((err) => {
        if (err.status === 401) logout();
        else setError('Unable to load your dashboard. Please try again.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <Loader text="Loading your dashboard…" />;
  if (error) return <ErrorState message={error} />;

  const totalCount = appointments.length;
  const upcomingList = appointments.filter((a) => ['booked', 'checked-in', 'in-consultation'].includes(a.status));
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;
  const nextConsultation = upcomingList[upcomingList.length - 1] || upcomingList[0] || null;
  const recentActivity = appointments.slice(0, 4);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name || 'Patient'}</h1>
          <p className="muted">Your personal healthcare summary, upcoming consultations, and recent activity.</p>
        </div>
        <Link to="/book" className="btn primary">
          <CalendarPlus size={17} />
          Book Consultation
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
            <div className="stat-label">Upcoming</div>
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

      <section className="overview-banner">
        <div className="card next-visit-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span className="muted" style={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '0.74rem', letterSpacing: '0.06em' }}>
              Next Scheduled Consultation
            </span>
            {nextConsultation && <StatusBadge status={nextConsultation.status} />}
          </div>
          {nextConsultation ? (
            <>
              <div>
                <h3 style={{ fontSize: '1.15rem', marginBottom: 4 }}>
                  {nextConsultation.doctorId?.name || 'Clinic Specialist'}
                </h3>
                <span className="muted">{nextConsultation.doctorId?.specialization || 'Specialist'}</span>
              </div>
              <div className="next-visit-meta">
                <span><CalendarClock size={15} /> {formatDate(nextConsultation.date)}</span>
                <span><Clock size={15} /> {formatTimeSlot(nextConsultation.timeSlot)}</span>
                <span><Stethoscope size={15} /> {nextConsultation.visitType}</span>
                <span className="mono">{nextConsultation.appointmentNo}</span>
              </div>
            </>
          ) : (
            <div>
              <h3>No upcoming consultations</h3>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                You have no active bookings right now. Schedule a clinic or video visit anytime.
              </p>
            </div>
          )}
        </div>

        <div className="card quick-action-card">
          <div>
            <h3 style={{ marginBottom: 6 }}>Quick Booking</h3>
            <p className="muted" style={{ margin: 0 }}>
              Find available specialists and save 20% on video consultations.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/book" className="btn primary sm">
              <CalendarPlus size={15} />
              Book Slot
            </Link>
            <Link to="/doctors" className="btn ghost sm">
              Find Doctors
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <div className="two-col-grid">
        <section className="card">
          <div className="section-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={18} style={{ color: 'var(--primary)' }} />
              <h2>Recent Appointment Activity</h2>
            </div>
            <Link to="/my-appointments" className="muted" style={{ fontWeight: 600 }}>View all</Link>
          </div>

          {!recentActivity.length ? (
            <p className="muted" style={{ margin: 0 }}>No appointment activity recorded yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {recentActivity.map((a) => (
                <div
                  key={a._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--surface-muted)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{a.doctorId?.name || 'Doctor'}</div>
                    <div className="muted" style={{ fontSize: '0.78rem' }}>
                      {formatDate(a.date)} · {formatTimeSlot(a.timeSlot)} · {a.visitType}
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="section-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileHeart size={18} style={{ color: 'var(--primary)' }} />
              <h2>Health Overview</h2>
            </div>
            <Link to="/health-records" className="muted" style={{ fontWeight: 600 }}>Manage</Link>
          </div>

          <div className="health-summary-grid">
            <div className="health-kv">
              <div className="health-kv-label">Blood Group</div>
              <div className="health-kv-val">{healthRecord?.bloodGroup || 'Not Recorded'}</div>
            </div>
            <div className="health-kv">
              <div className="health-kv-label">Allergies</div>
              <div className="health-kv-val">{healthRecord?.allergies || 'Not Recorded'}</div>
            </div>
            <div className="health-kv">
              <div className="health-kv-label">Conditions</div>
              <div className="health-kv-val">{healthRecord?.conditions || 'Not Recorded'}</div>
            </div>
            <div className="health-kv">
              <div className="health-kv-label">Emergency Contact</div>
              <div className="health-kv-val">
                {healthRecord?.emergencyContactName || healthRecord?.emergencyContactPhone || 'Not Recorded'}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
