import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  CircleAlert,
  Clock,
  LoaderCircle,
  MapPin,
  Sparkles,
  Stethoscope,
  Sun,
  Sunset,
  Video,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BookingConfirmationModal from '../components/BookingConfirmationModal';
import { ErrorState, Loader } from '../components/Feedback';
import { AFTERNOON_SLOTS, MORNING_SLOTS, calculateFee, formatTimeSlot, todayInput } from '../utils/helpers';

const getUpcomingDays = (count = 7) => {
  const days = [];
  const base = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    days.push({
      iso,
      weekday: i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  return days;
};

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const showToast = useToast();
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Controlled form inputs (24h values preserved for API compatibility)
  const [doctorId, setDoctorId] = useState(() => searchParams.get('doctorId') || '');
  const [date, setDate] = useState(todayInput);
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  const step2Ref = useRef(null);
  const step3Ref = useRef(null);
  const upcomingDays = getUpcomingDays(7);

  useEffect(() => {
    api('/doctors')
      .then((data) => setDoctors(data.doctors))
      .catch(() => setLoadError('Unable to load doctors. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  // Derived during render, never stored in state.
  const selected = doctors.find((d) => d._id === doctorId);
  const payableFee = selected ? calculateFee(selected.consultationFee, visitType) : null;
  const videoSavings = selected ? selected.consultationFee - calculateFee(selected.consultationFee, 'video') : 0;

  const scrollToSection = (ref) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleSelectDoctor = (id) => {
    setDoctorId(id);
    setError('');
    scrollToSection(step2Ref);
  };

  const handleSelectSlot = (slot) => {
    setTimeSlot(slot);
    setError('');
    scrollToSection(step3Ref);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return; // Prevent duplicate submissions
    setError('');
    if (!doctorId || !date || !timeSlot) {
      return setError('Please select an available doctor, date, and time slot.');
    }

    setBusy(true);
    try {
      const { appointment } = await api('/appointments', {
        method: 'POST',
        token,
        body: { doctorId, date, timeSlot, visitType },
      });
      setConfirmedAppointment(appointment);
      setTimeSlot('');
      showToast(`Appointment ${appointment.appointmentNo} confirmed`);
    } catch (err) {
      if (err.status === 401) return logout();
      const friendlyMessage =
        err.status === 409
          ? 'This time slot is already booked for the selected doctor. Please choose another slot.'
          : err.message || 'Unable to confirm booking. Please try again.';
      setError(friendlyMessage);
      showToast(friendlyMessage, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBookAnother = () => {
    setConfirmedAppointment(null);
    setTimeSlot('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) return <Loader text="Loading specialists…" />;
  if (loadError) return <ErrorState message={loadError} />;

  return (
    <>
      <form onSubmit={submit}>
        <div className="page-header">
          <div>
            <h1>Book an Appointment</h1>
            <p className="muted">Choose your specialist, pick a convenient slot, and select clinic or video consultation.</p>
          </div>
        </div>

        <div className="booking-grid">
          <div>
            <section className="card section-card">
              <div className="section-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Stethoscope size={19} style={{ color: 'var(--primary)' }} />
                  <h2>Select a Specialist</h2>
                </div>
                <span className="step-chip">Step 1 of 3</span>
              </div>

              <div className="doctors-grid">
                {doctors.map((d) => {
                  const isSelected = doctorId === d._id;
                  return (
                    <label
                      key={d._id}
                      className={`doctor-card ${isSelected ? 'selected' : ''} ${d.isAvailable ? '' : 'disabled'}`}
                    >
                      <input
                        type="radio"
                        name="doctor"
                        value={d._id}
                        checked={isSelected}
                        disabled={!d.isAvailable}
                        onChange={(e) => handleSelectDoctor(e.target.value)}
                      />
                      <div className="doctor-top">
                        <span className="doctor-avatar">{d.name.replace('Dr. ', '').charAt(0)}</span>
                        <span className={`badge ${d.isAvailable ? 'green' : 'grey'}`}>
                          {d.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                      <div>
                        <div className="doctor-name">{d.name}</div>
                        <div className="doctor-spec">{d.specialization}</div>
                      </div>
                      <div className="doctor-foot">
                        <span className="muted">Consultation</span>
                        <span className="doctor-fee">₹{d.consultationFee}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>

            <section ref={step2Ref} className="card section-card">
              <div className="section-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CalendarDays size={19} style={{ color: 'var(--primary)' }} />
                  <h2>Date & Time Slot</h2>
                </div>
                <span className="step-chip">Step 2 of 3</span>
              </div>

              <div className="calendar-strip" role="group" aria-label="Quick date selector">
                {upcomingDays.map((day) => (
                  <button
                    key={day.iso}
                    type="button"
                    className={`day-pill ${date === day.iso ? 'active' : ''}`}
                    onClick={() => setDate(day.iso)}
                  >
                    <span className="day-pill-wk">{day.weekday}</span>
                    <span className="day-pill-num">{day.dayNum}</span>
                    <span className="day-pill-wk">{day.month}</span>
                  </button>
                ))}
              </div>

              <div className="field">
                <label htmlFor="booking-date">Or pick a specific date</label>
                <input
                  id="booking-date"
                  type="date"
                  className="input"
                  value={date}
                  min={todayInput()}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="slot-group">
                <div className="slot-group-label">
                  <Sun size={14} style={{ color: 'var(--primary)' }} />
                  <span>Morning (9:00 AM – 11:30 AM)</span>
                </div>
                <div className="slots-grid">
                  {MORNING_SLOTS.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      className={`slot-btn ${timeSlot === slot ? 'active' : ''}`}
                      aria-pressed={timeSlot === slot}
                      onClick={() => handleSelectSlot(slot)}
                    >
                      <Clock size={14} />
                      {formatTimeSlot(slot)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="slot-group">
                <div className="slot-group-label">
                  <Sunset size={14} style={{ color: 'var(--primary)' }} />
                  <span>Afternoon (12:00 PM – 12:30 PM)</span>
                </div>
                <div className="slots-grid">
                  {AFTERNOON_SLOTS.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      className={`slot-btn ${timeSlot === slot ? 'active' : ''}`}
                      aria-pressed={timeSlot === slot}
                      onClick={() => handleSelectSlot(slot)}
                    >
                      <Clock size={14} />
                      {formatTimeSlot(slot)}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section ref={step3Ref} className="card section-card" style={{ marginBottom: 0 }}>
              <div className="section-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Video size={19} style={{ color: 'var(--primary)' }} />
                  <h2>Consultation Mode</h2>
                </div>
                <span className="step-chip">Step 3 of 3</span>
              </div>

              <div className="visit-options">
                <label className={`visit-option ${visitType === 'in-person' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="in-person"
                    checked={visitType === 'in-person'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <MapPin size={20} style={{ color: 'var(--primary)', marginTop: 2 }} />
                  <div>
                    <strong>In-person Clinic Visit</strong>
                    <span>Standard consultation fee at the clinic desk.</span>
                  </div>
                </label>

                <label className={`visit-option ${visitType === 'video' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <Video size={20} style={{ color: 'var(--primary)', marginTop: 2 }} />
                  <div>
                    <strong>Video Consultation (Save 20%)</strong>
                    <span>80% of standard fee · consult remotely.</span>
                  </div>
                </label>
              </div>
            </section>
          </div>

          <aside className="card summary-card">
            <h2>Booking Summary</h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>Review your visit details before confirming.</p>

            <div className="summary-rows">
              <div className="summary-row">
                <span>Specialist</span>
                <strong>{selected ? selected.name : 'Not selected'}</strong>
              </div>
              <div className="summary-row">
                <span>Department</span>
                <strong>{selected ? selected.specialization : '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Date</span>
                <strong>{date ? date.split('-').reverse().join('/') : 'Not selected'}</strong>
              </div>
              <div className="summary-row">
                <span>Time slot</span>
                <strong>{timeSlot ? formatTimeSlot(timeSlot) : 'Not selected'}</strong>
              </div>
              <div className="summary-row">
                <span>Visit type</span>
                <strong style={{ textTransform: 'capitalize' }}>{visitType}</strong>
              </div>
            </div>

            {visitType === 'video' && (
              <div className="savings-pill">
                <Sparkles size={15} />
                <span>
                  {selected
                    ? `You save ₹${videoSavings} with Video Visit (20% off)`
                    : 'Video visits save 20% on consultation fees'}
                </span>
              </div>
            )}

            <div className="payable-total">
              <span className="muted" style={{ fontWeight: 600 }}>Payable fee:</span>
              <span className="amount">₹{payableFee ?? '___'}</span>
            </div>

            {error && (
              <div className="alert error" role="alert">
                <CircleAlert size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn primary block"
              disabled={busy || !doctorId || !date || !timeSlot}
            >
              {busy && <LoaderCircle size={16} className="spin" />}
              {busy ? 'Confirming booking…' : 'Confirm booking'}
            </button>
          </aside>
        </div>
      </form>

      <BookingConfirmationModal
        appointment={confirmedAppointment}
        onBookAnother={handleBookAnother}
      />
    </>
  );
}
