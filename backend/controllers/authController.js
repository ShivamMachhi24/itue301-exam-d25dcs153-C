const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');

// Only these fields ever leave the server (never the password hash).
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role });

const register = async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (typeof password !== 'string' || password.length < 6) {
    throw httpError(400, 'Password must be at least 6 characters');
  }

  // Any "role" sent by the client is ignored: public sign-up always creates a patient.
  const user = await User.create({
    name,
    email,
    phone,
    password: await bcrypt.hash(password, 10),
    role: 'patient',
  });

  res.status(201).json({ success: true, user: publicUser(user) });
};

const login = async (req, res) => {
  const { email, password } = req.body || {};
  // Type check also blocks query-injection objects such as { "$ne": null }.
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw httpError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw httpError(401, 'Invalid email or password');
  }

  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ success: true, token, user: publicUser(user) });
};

module.exports = { register, login };
