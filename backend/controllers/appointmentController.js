const crypto = require('crypto');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');
const calculateFee = require('../utils/fee');
const httpError = require('../utils/httpError');
const { STATUS_FLOW } = require('../utils/constants');

const DOCTOR_FIELDS = 'name specialization';

const bookAppointment = async (req, res) => {
  const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
  const date = new Date(`${req.body.date}T00:00:00.000Z`); // midnight UTC

  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isAvailable) throw httpError(400, 'Doctor does not exist or is not available');

  const clash = await Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } });
  if (clash) throw httpError(409, 'This time slot is already booked for the selected doctor');

  // Fee, status, number and patient come from the server, never from the request body.
  const appointment = await Appointment.create({
    appointmentNo: `MS${Date.now()}${crypto.randomInt(100, 1000)}`,
    patientId: req.user.id,
    doctorId,
    date,
    timeSlot,
    visitType,
    fee: calculateFee(doctor.consultationFee, visitType),
  });

  // emit() only starts the async listener; we do not wait for the reminder.
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: req.body.date,
    timeSlot,
  });

  await appointment.populate('doctorId', DOCTOR_FIELDS);
  res.status(201).json({ success: true, appointment });
};

const myAppointments = async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, timeSlot: 1 })
    .populate('doctorId', DOCTOR_FIELDS);
  res.json({ success: true, appointments });
};

// Extra read-only endpoint so the doctor panel has a list to work with.
const allAppointments = async (req, res) => {
  const appointments = await Appointment.find()
    .sort({ date: -1, timeSlot: 1 })
    .populate('doctorId', DOCTOR_FIELDS)
    .populate('patientId', 'name phone');
  res.json({ success: true, appointments });
};

const cancelAppointment = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw httpError(404, 'Appointment not found');
  if (String(appointment.patientId) !== req.user.id) {
    throw httpError(403, 'You can only cancel your own appointment');
  }
  if (appointment.status !== 'booked') throw httpError(400, 'Only a booked appointment can be cancelled');

  appointment.status = 'cancelled';
  await appointment.save();
  await appointment.populate('doctorId', DOCTOR_FIELDS);
  res.json({ success: true, appointment });
};

const updateStatus = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw httpError(404, 'Appointment not found');

  const next = STATUS_FLOW[STATUS_FLOW.indexOf(appointment.status) + 1];
  const requested = req.body?.status;
  // A cancelled or completed appointment has no next step.
  if (appointment.status === 'cancelled' || !next || requested !== next) {
    throw httpError(400, `Invalid status change from ${appointment.status} to ${requested}`);
  }

  appointment.status = next;
  await appointment.save();
  await appointment.populate('doctorId', DOCTOR_FIELDS);
  res.json({ success: true, appointment });
};

module.exports = { bookAppointment, myAppointments, allAppointments, cancelAppointment, updateStatus };
