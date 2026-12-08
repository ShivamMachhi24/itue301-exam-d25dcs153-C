import { CalendarDays, Clock, IndianRupee, MapPin, Stethoscope, Video, XCircle } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatDate, formatTimeSlot } from '../utils/helpers';

const STEPS = ['booked', 'checked-in', 'in-consultation', 'completed'];

// Presentational only: receives data and callbacks, never calls the API.
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const stepIndex = STEPS.indexOf(status);

  return (
    <article className="card appointment-card">
      <header className="appointment-card-head">
        <span className="muted mono">{appointmentNo}</span>
        <StatusBadge status={status} />
      </header>

      <div className="appointment-doctor">
        <div className="appointment-doctor-icon">
          <Stethoscope size={18} />
        </div>
        <div>
          <h3>{doctorName}</h3>
          <span className="muted">{visitType === 'video' ? 'Video Consultation' : 'In-Person Clinic Visit'}</span>
        </div>
      </div>

      <div className="appointment-meta">
        <div className="appointment-meta-item">
          <CalendarDays size={15} />
          <span>{formatDate(date)}</span>
        </div>
        <div className="appointment-meta-item">
          <Clock size={15} />
          <span>{formatTimeSlot(timeSlot)}</span>
        </div>
        <div className="appointment-meta-item">
          {visitType === 'video' ? <Video size={15} /> : <MapPin size={15} />}
          <span>{visitType}</span>
          {visitType === 'video' && <span className="tag">VIDEO</span>}
        </div>
        <div className="appointment-meta-item">
          <IndianRupee size={15} />
          <strong>{fee}</strong>
        </div>
      </div>

      <div className="progress-track" aria-label={`Visit progress: ${status}`}>
        {STEPS.map((step, i) => (
          <span
            key={step}
            className={`progress-step ${
              status === 'cancelled' ? 'cancelled' : i <= stepIndex ? 'done' : ''
            }`}
          />
        ))}
      </div>

      {status === 'booked' && (
        <button type="button" className="btn danger-outline sm block" onClick={() => onCancel(appointmentNo)}>
          <XCircle size={15} />
          Cancel appointment
        </button>
      )}
    </article>
  );
}
