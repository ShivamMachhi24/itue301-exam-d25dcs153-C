import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarCheck2,
  CalendarX,
  CheckCircle2,
  Phone,
  Search,
  Stethoscope,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState, Loader } from '../components/Feedback';
import { STATUSES, formatDate, formatTimeSlot } from '../utils/helpers';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const showToast = useToast();
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    Promise.all([api('/doctors'), api('/appointments', { token })])
      .then(([d, a]) => {
        setDoctors(d.doctors);
        setAppointments(a.appointments);
      })
      .catch((err) => (err.status === 401 ? logout() : setError('Unable to load the doctor panel.')))
      .finally(() => setLoading(false));
  }, [token]);

  // Shared handling for both PATCH actions.
  const patch = async (id, path, body, onSuccess) => {
    setBusyId(id);
    try {
      onSuccess(await api(path, { method: 'PATCH', token, body }));
    } catch (err) {
      if (err.status === 401) logout();
      else showToast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  const toggleDoctor = (d) =>
    patch(d._id, `/doctors/${d._id}`, { isAvailable: !d.isAvailable }, ({ doctor }) => {
      setDoctors((list) => list.map((x) => (x._id === doctor._id ? doctor : x)));
      showToast(`${doctor.name} is now ${doctor.isAvailable ? 'available' : 'unavailable'}`);
    });

  const advance = (a) =>
    patch(a._id, `/appointments/${a._id}/status`, { status: NEXT_STATUS[a.status] }, ({ appointment }) => {
      // Keep the populated patient details, take the new status from the server.
      setAppointments((list) => list.map((x) => (x._id === a._id ? { ...x, status: appointment.status } : x)));
      showToast(`${a.appointmentNo} moved to ${appointment.status}`);
    });

  if (loading) return <Loader text="Loading doctor tools…" />;
  if (error) return <ErrorState message={error} />;

  const activeQueueCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const availableDoctorsCount = doctors.filter((d) => d.isAvailable).length;

  const q = search.trim().toLowerCase();
  const visibleQueue = appointments.filter((a) => {
    const matchStatus = statusFilter === 'All' || a.status === statusFilter;
    const matchQuery =
      !q ||
      a.appointmentNo?.toLowerCase().includes(q) ||
      a.patientId?.name?.toLowerCase().includes(q) ||
      a.doctorId?.name?.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Doctor Panel</h1>
          <p className="muted">Manage specialist availability and advance patients through the clinic visit workflow.</p>
        </div>
      </div>

      <section className="stats-grid" aria-label="Clinic statistics">
        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Appointments</div>
            <div className="stat-value">{appointments.length}</div>
          </div>
          <span className="stat-icon teal"><CalendarCheck2 size={20} /></span>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Active Queue</div>
            <div className="stat-value">{activeQueueCount}</div>
          </div>
          <span className="stat-icon blue"><Activity size={20} /></span>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Completed Visits</div>
            <div className="stat-value">{completedCount}</div>
          </div>
          <span className="stat-icon emerald"><CheckCircle2 size={20} /></span>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Doctors Available</div>
            <div className="stat-value">{availableDoctorsCount}/{doctors.length}</div>
          </div>
          <span className="stat-icon slate"><Stethoscope size={20} /></span>
        </div>
      </section>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2>Doctor Availability</h2>
        <span className="muted">{availableDoctorsCount} active</span>
      </div>
      <div className="toggle-grid">
        {doctors.map((d) => (
          <div key={d._id} className="card toggle-card">
            <div>
              <strong style={{ display: 'block', marginBottom: 2 }}>{d.name}</strong>
              <div className="muted">{d.specialization} · ₹{d.consultationFee}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={d.isAvailable}
              aria-label={`Availability of ${d.name}`}
              className="switch"
              disabled={busyId === d._id}
              onClick={() => toggleDoctor(d)}
            />
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2>Appointment Queue</h2>
        <span className="muted">Showing {visibleQueue.length} of {appointments.length}</span>
      </div>

      <div className="card filter-bar">
        <div className="input-wrap filter-search">
          <span className="input-icon"><Search size={16} /></span>
          <input
            type="search"
            className="input has-icon"
            placeholder="Search patient, doctor, or appointment no.…"
            aria-label="Search appointment queue"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input filter-select"
          aria-label="Filter queue by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {['All', ...STATUSES].map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'Status: All' : s}
            </option>
          ))}
        </select>
      </div>

      {!visibleQueue.length ? (
        <EmptyState
          icon={CalendarX}
          title={appointments.length ? 'No matching queue entries' : 'No appointments yet'}
          description={
            appointments.length
              ? 'Adjust your search or status filter to see more appointments.'
              : 'New patient bookings will appear here automatically.'
          }
        />
      ) : (
        <div className="card table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Appointment</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Schedule</th>
                  <th>Visit</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleQueue.map((a) => (
                  <tr key={a._id}>
                    <td className="mono">{a.appointmentNo}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Users size={15} style={{ color: 'var(--muted)' }} />
                        <div>
                          <div style={{ fontWeight: 600 }}>{a.patientId?.name || 'Patient'}</div>
                          {a.patientId?.phone && (
                            <div className="muted" style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Phone size={11} /> {a.patientId.phone}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{a.doctorId?.name || 'Doctor'}</div>
                      <div className="muted" style={{ fontSize: '0.76rem' }}>{a.doctorId?.specialization}</div>
                    </td>
                    <td>
                      <div>{formatDate(a.date)}</div>
                      <div className="muted" style={{ fontSize: '0.76rem' }}>{formatTimeSlot(a.timeSlot)}</div>
                    </td>
                    <td>
                      <span style={{ textTransform: 'capitalize' }}>{a.visitType}</span>
                      {a.visitType === 'video' && <span className="tag" style={{ marginLeft: 6 }}>VIDEO</span>}
                    </td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      {NEXT_STATUS[a.status] ? (
                        <button
                          type="button"
                          className="btn ghost sm"
                          disabled={busyId === a._id}
                          onClick={() => advance(a)}
                        >
                          Mark {NEXT_STATUS[a.status]}
                          <ArrowRight size={14} />
                        </button>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
