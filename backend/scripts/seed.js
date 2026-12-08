// Safe to run again: it upserts by name/email and never deletes appointments.
require('dotenv').config({ quiet: true });
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

// Demo specialist profiles for MediSlot demonstration.
const doctors = [
  {
    name: 'Dr. Anika Sharma',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
    qualifications: 'MBBS, MD (General Medicine), DM (Cardiology)',
    experienceYears: 12,
    bio: 'Demo Specialist Profile: Focuses on preventive cardiology, hypertension management, and non-invasive cardiac evaluations.',
    languages: ['English', 'Hindi', 'Gujarati'],
    consultationTypes: ['in-person', 'video'],
  },
  {
    name: 'Dr. Rohan Mehta',
    specialization: 'General Medicine',
    consultationFee: 500,
    isAvailable: true,
    qualifications: 'MBBS, MD (Internal Medicine)',
    experienceYears: 9,
    bio: 'Demo Specialist Profile: Primary care physician supporting acute illness consultations, routine health screenings, and chronic care follow-ups.',
    languages: ['English', 'Hindi', 'Gujarati'],
    consultationTypes: ['in-person', 'video'],
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    consultationFee: 650,
    isAvailable: true,
    qualifications: 'MBBS, MD (Dermatology, Venereology & Leprosy)',
    experienceYears: 8,
    bio: 'Demo Specialist Profile: Provides clinical dermatology consultations for skin allergies, eczema, acne care, and preventive skin checks.',
    languages: ['English', 'Hindi', 'Malayalam'],
    consultationTypes: ['in-person', 'video'],
  },
  {
    name: 'Dr. Vikram Desai',
    specialization: 'Orthopaedics',
    consultationFee: 900,
    isAvailable: false,
    qualifications: 'MBBS, MS (Orthopaedics)',
    experienceYears: 14,
    bio: 'Demo Specialist Profile: Specializes in joint pain assessment, sports injury rehabilitation, and musculoskeletal care.',
    languages: ['English', 'Hindi', 'Gujarati'],
    consultationTypes: ['in-person', 'video'],
  },
];

const seed = async () => {
  const { DOCTOR_EMAIL, DOCTOR_PASSWORD } = process.env;
  if (!DOCTOR_EMAIL || !DOCTOR_PASSWORD) throw new Error('Set DOCTOR_EMAIL and DOCTOR_PASSWORD in .env');

  await connectDB();
  await Appointment.init(); // build the indexes
  for (const doctor of doctors) {
    await Doctor.updateOne({ name: doctor.name }, doctor, { upsert: true, runValidators: true });
  }
  // The doctor role is set directly here; the register API can never create it.
  await User.updateOne(
    { email: DOCTOR_EMAIL.toLowerCase() },
    {
      name: 'Clinic Doctor',
      phone: '9876543210',
      role: 'doctor',
      password: await bcrypt.hash(DOCTOR_PASSWORD, 10),
    },
    { upsert: true, runValidators: true }
  );
  console.log(`Seeded ${doctors.length} doctors and doctor login ${DOCTOR_EMAIL}`);
};

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
