const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Doctor name is required'], trim: true },
    specialization: { type: String, required: [true, 'Specialization is required'], trim: true },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [100, 'Consultation fee must be at least 100'],
      max: [5000, 'Consultation fee cannot exceed 5000'],
    },
    isAvailable: { type: Boolean, default: true },
    qualifications: { type: String, trim: true, default: '' },
    experienceYears: { type: Number, min: [0, 'Experience cannot be negative'], default: 0 },
    bio: { type: String, trim: true, default: '' },
    languages: { type: [String], default: ['English'] },
    consultationTypes: {
      type: [String],
      enum: ['in-person', 'video'],
      default: ['in-person', 'video'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Doctor', doctorSchema);
