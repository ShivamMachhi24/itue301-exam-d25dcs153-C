const Doctor = require('../models/Doctor');
const { cache, DOCTORS_KEY } = require('../utils/cache');
const httpError = require('../utils/httpError');

const listDoctors = async (req, res) => {
  const cached = cache.get(DOCTORS_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.json({ success: true, doctors: cached });
  }

  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  cache.set(DOCTORS_KEY, doctors);
  res.set('X-Cache', 'MISS');
  res.json({ success: true, doctors });
};

// Sets isAvailable if a boolean is sent, otherwise flips the current value.
const toggleAvailability = async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw httpError(404, 'Doctor not found');

  const { isAvailable } = req.body || {};
  if (isAvailable !== undefined && typeof isAvailable !== 'boolean') {
    throw httpError(400, 'isAvailable must be true or false');
  }
  doctor.isAvailable = isAvailable ?? !doctor.isAvailable;
  await doctor.save();

  cache.del(DOCTORS_KEY); // next GET /doctors is a MISS with fresh data
  res.json({ success: true, doctor });
};

module.exports = { listDoctors, toggleAvailability };
