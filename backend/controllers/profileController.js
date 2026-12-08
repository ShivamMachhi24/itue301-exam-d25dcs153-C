const User = require('../models/User');
const HealthRecord = require('../models/HealthRecord');
const httpError = require('../utils/httpError');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role });

// Always scoped strictly to req.user.id so a patient can never access another patient's record.
const getMyProfile = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw httpError(404, 'User not found');

  const healthRecord = await HealthRecord.findOne({ userId: req.user.id }).lean();
  res.json({ success: true, user: publicUser(user), healthRecord: healthRecord || null });
};

const updateMyProfile = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw httpError(404, 'User not found');

  const {
    name,
    email,
    phone,
    dateOfBirth,
    gender,
    bloodGroup,
    heightCm,
    weightKg,
    allergies,
    conditions,
    medications,
    emergencyContactName,
    emergencyContactPhone,
  } = req.body || {};

  if (typeof name === 'string' && name.trim()) user.name = name.trim();
  if (typeof email === 'string' && email.trim()) user.email = email.trim().toLowerCase();
  if (typeof phone === 'string' && phone.trim()) user.phone = phone.trim();
  await user.save();

  const recordPayload = {
    userId: req.user.id,
    ...(dateOfBirth !== undefined && { dateOfBirth: String(dateOfBirth || '').trim() }),
    ...(gender !== undefined && { gender: String(gender || '') }),
    ...(bloodGroup !== undefined && { bloodGroup: String(bloodGroup || '') }),
    ...(heightCm !== undefined && { heightCm: heightCm === '' || heightCm === null ? null : Number(heightCm) }),
    ...(weightKg !== undefined && { weightKg: weightKg === '' || weightKg === null ? null : Number(weightKg) }),
    ...(allergies !== undefined && { allergies: String(allergies || '').trim() }),
    ...(conditions !== undefined && { conditions: String(conditions || '').trim() }),
    ...(medications !== undefined && { medications: String(medications || '').trim() }),
    ...(emergencyContactName !== undefined && { emergencyContactName: String(emergencyContactName || '').trim() }),
    ...(emergencyContactPhone !== undefined && { emergencyContactPhone: String(emergencyContactPhone || '').trim() }),
  };

  const healthRecord = await HealthRecord.findOneAndUpdate(
    { userId: req.user.id },
    { $set: recordPayload },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  res.json({ success: true, user: publicUser(user), healthRecord });
};

module.exports = { getMyProfile, updateMyProfile };
