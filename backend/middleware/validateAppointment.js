const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES } = require('../utils/constants');
const httpError = require('../utils/httpError');

// Today's calendar date (server's local time) as YYYY-MM-DD.
const today = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// Accepts only a real calendar date written as YYYY-MM-DD (rejects 2027-02-30).
const isRealDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

// Runs before the controller, so bad input never reaches the database.
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body || {};
  const errors = [];

  if (typeof doctorId !== 'string' || !mongoose.isValidObjectId(doctorId)) {
    errors.push('doctorId must be a valid id');
  }
  if (!isRealDate(date)) errors.push('date must be a valid date (YYYY-MM-DD)');
  else if (date < today()) errors.push('date cannot be in the past');
  if (!TIME_SLOTS.includes(timeSlot)) errors.push(`timeSlot must be one of ${TIME_SLOTS.join(', ')}`);
  if (!VISIT_TYPES.includes(visitType)) errors.push(`visitType must be ${VISIT_TYPES.join(' or ')}`);

  if (errors.length) return next(httpError(400, errors.join('; ')));
  next();
};

module.exports = validateAppointment;
