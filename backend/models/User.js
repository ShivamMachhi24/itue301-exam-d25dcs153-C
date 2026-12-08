const mongoose = require('mongoose');
const { ROLES } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    },
    // select:false keeps the hash out of query results unless asked for explicitly.
    password: { type: String, required: [true, 'Password is required'], select: false },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      match: [/^\d{10}$/, 'Phone must be exactly 10 digits'],
    },
    role: { type: String, enum: ROLES, default: 'patient' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
