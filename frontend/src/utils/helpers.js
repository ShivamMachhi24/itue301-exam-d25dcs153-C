export const MORNING_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30'];
export const AFTERNOON_SLOTS = ['12:00', '12:30'];
export const TIME_SLOTS = [...MORNING_SLOTS, ...AFTERNOON_SLOTS];
export const STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

// Same rule as the server. The server's value is the one that gets saved.
export const calculateFee = (consultationFee, visitType) =>
  visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;

// "2026-12-08T00:00:00.000Z" -> "08/12/2026" (string split avoids time-zone shifts)
export const formatDate = (iso) => iso.slice(0, 10).split('-').reverse().join('/');

// "09:00" -> "9:00 AM", "12:30" -> "12:30 PM" (keeps 24h value intact for API)
export const formatTimeSlot = (slot) => {
  if (!slot || !slot.includes(':')) return slot;
  const [hStr, mStr] = slot.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${mStr} ${period}`;
};

export const todayInput = () => {
  const now = new Date();
  return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

// Generates and downloads a standard .ics calendar event for a 30-minute consultation.
export const downloadAppointmentICS = ({ appointmentNo, doctorName, specialization, date, timeSlot, visitType, fee }) => {
  const datePart = date.slice(0, 10).replace(/-/g, '');
  const [h, m] = timeSlot.split(':').map(Number);
  const startMin = h * 60 + m;
  const endMin = startMin + 30;
  const pad = (n) => String(n).padStart(2, '0');
  const dtStart = `${datePart}T${pad(Math.floor(startMin / 60))}${pad(startMin % 60)}00`;
  const dtEnd = `${datePart}T${pad(Math.floor(endMin / 60))}${pad(endMin % 60)}00`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MediSlot//Clinic Appointment//EN',
    'BEGIN:VEVENT',
    `UID:${appointmentNo}@medislot`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:MediSlot Consultation - ${doctorName}`,
    `DESCRIPTION:Appointment ${appointmentNo}\\nDoctor: ${doctorName}${specialization ? ` (${specialization})` : ''}\\nVisit Type: ${visitType}\\nFee: INR ${fee}`,
    `LOCATION:${visitType === 'video' ? 'Online Video Consultation' : 'MediSlot Clinic'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MediSlot-${appointmentNo}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
