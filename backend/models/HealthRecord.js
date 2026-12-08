const mongoose = require('mongoose');

const healthRecordSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    dateOfBirth: { type: String, trim: true, default: '' },
    gender: { type: String, enum: ['', 'Male', 'Female', 'Other', 'Prefer not to say'], default: '' },
    bloodGroup: { type: String, enum: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], default: '' },
    heightCm: { type: Number, min: [0, 'Height must be positive'], max: [300, 'Height cannot exceed 300 cm'], default: null },
    weightKg: { type: Number, min: [0, 'Weight must be positive'], max: [500, 'Weight cannot exceed 500 kg'], default: null },
    allergies: { type: String, trim: true, default: '' },
    conditions: { type: String, trim: true, default: '' },
    medications: { type: String, trim: true, default: '' },
    emergencyContactName: { type: String, trim: true, default: '' },
    emergencyContactPhone: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => v === '' || /^\d{10}$/.test(v),
        message: 'Emergency contact phone must be 10 digits',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('HealthRecord', healthRecordSchema);
