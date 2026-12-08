const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const VISIT_TYPES = ['in-person', 'video'];
// Order matters: an appointment may only move one step to the right.
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];
const STATUSES = [...STATUS_FLOW, 'cancelled'];
const ROLES = ['patient', 'doctor', 'admin'];

module.exports = { TIME_SLOTS, VISIT_TYPES, STATUS_FLOW, STATUSES, ROLES };
