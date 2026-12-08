import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Check, ClipboardList, Copy, Printer, RotateCcw } from 'lucide-react';
import { downloadAppointmentICS, formatDate, formatTimeSlot } from '../utils/helpers';

export default function BookingConfirmationModal({ appointment, onBookAnother }) {
  const [copied, setCopied] = useState(false);

  if (!appointment) return null;

  const doctorName = appointment.doctorId?.name || 'Clinic Specialist';
  const specialization = appointment.doctorId?.specialization || '';
  const formattedDate = formatDate(appointment.date);
  const formattedTime = formatTimeSlot(appointment.timeSlot);
  const visitLabel = appointment.visitType === 'video' ? 'Video Consultation' : 'In-person Clinic Visit';

  const copyAppointmentNo = async () => {
    try {
      await navigator.clipboard.writeText(appointment.appointmentNo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  const handleCalendar = () => {
    downloadAppointmentICS({
      appointmentNo: appointment.appointmentNo,
      doctorName,
      specialization,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      visitType: appointment.visitType,
      fee: appointment.fee,
    });
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="booking-confirmed-title">
      <div className="card confirm-modal">
        <div className="confirm-hero">
          <div className="confetti-burst" aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="confetti-piece" />
            ))}
          </div>

          <div className="check-circle">
            <svg className="check-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
              <path className="check-path" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h2 id="booking-confirmed-title" style={{ fontSize: '1.35rem', marginBottom: 4 }}>
            Appointment Confirmed
          </h2>
          <p className="muted" style={{ margin: 0 }}>
            Your slot has been reserved and a confirmation reminder is queued.
          </p>
        </div>

        <div className="appt-no-box">
          <div>
            <div className="confirm-detail-label">Appointment Number</div>
            <div className="mono" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
              {appointment.appointmentNo}
            </div>
          </div>
          <button type="button" className="btn ghost sm" onClick={copyAppointmentNo}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="confirm-details-grid">
          <div>
            <div className="confirm-detail-label">Doctor</div>
            <div className="confirm-detail-val">{doctorName}</div>
            {specialization && <div className="muted" style={{ fontSize: '0.78rem' }}>{specialization}</div>}
          </div>
          <div>
            <div className="confirm-detail-label">Date & Time</div>
            <div className="confirm-detail-val">{formattedDate}</div>
            <div className="muted" style={{ fontSize: '0.78rem' }}>{formattedTime}</div>
          </div>
          <div>
            <div className="confirm-detail-label">Consultation Type</div>
            <div className="confirm-detail-val">{visitLabel}</div>
          </div>
          <div>
            <div className="confirm-detail-label">Payable Fee</div>
            <div className="confirm-detail-val" style={{ color: 'var(--primary)' }}>₹{appointment.fee}</div>
          </div>
        </div>

        <div className="confirm-actions-grid">
          <Link to="/my-appointments" className="btn primary">
            <ClipboardList size={16} />
            View My Appointments
          </Link>
          <button type="button" className="btn ghost" onClick={() => window.print()}>
            <Printer size={16} />
            Download Slip
          </button>
          <button type="button" className="btn ghost" onClick={handleCalendar}>
            <CalendarPlus size={16} />
            Add to Calendar
          </button>
          <button type="button" className="btn ghost" onClick={onBookAnother}>
            <RotateCcw size={16} />
            Book Another
          </button>
        </div>
      </div>

      {/* Printable confirmation slip (visible only during window.print()) */}
      <div className="print-slip" aria-hidden="true">
        <div className="print-slip-box">
          <h1 style={{ margin: '0 0 4px', fontSize: '1.5rem' }}>MediSlot Clinic</h1>
          <p style={{ margin: '0 0 20px', color: '#475569' }}>Official Appointment Confirmation Slip</p>
          <div className="print-slip-row"><span>Appointment No.</span><strong>{appointment.appointmentNo}</strong></div>
          <div className="print-slip-row"><span>Doctor</span><strong>{doctorName}{specialization ? ` (${specialization})` : ''}</strong></div>
          <div className="print-slip-row"><span>Date</span><strong>{formattedDate}</strong></div>
          <div className="print-slip-row"><span>Time Slot</span><strong>{formattedTime}</strong></div>
          <div className="print-slip-row"><span>Consultation Type</span><strong>{visitLabel}</strong></div>
          <div className="print-slip-row"><span>Status</span><strong style={{ textTransform: 'capitalize' }}>{appointment.status}</strong></div>
          <div className="print-slip-row" style={{ borderBottom: 0 }}><span>Payable Fee</span><strong>₹{appointment.fee}</strong></div>
        </div>
      </div>
    </div>
  );
}
