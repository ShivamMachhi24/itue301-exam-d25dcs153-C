const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES, STATUSES, STATUS_FLOW } = require('../utils/constants');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: Date, required: true },
    timeSlot: { type: String, enum: TIME_SLOTS, required: true },
    visitType: { type: String, enum: VISIT_TYPES, default: 'in-person' },
    fee: { type: Number, min: 0 },
    status: { type: String, enum: STATUSES, default: 'booked' },
  },
  { timestamps: true }
);

// Compound indexes required by the question paper.
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
appointmentSchema.index({ patientId: 1, date: -1 });

// Safety net against two simultaneous requests: MongoDB itself refuses a second
// non-cancelled booking for the same doctor, date and slot. Cancelled documents
// are left out of the index, so a cancelled slot can be booked again.
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    name: 'unique_active_slot',
    unique: true,
    partialFilterExpression: { status: { $in: STATUS_FLOW } },
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
