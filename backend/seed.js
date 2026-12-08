require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  const doctors = [
    { name: 'Dr. Aarav Shah', specialization: 'Cardiology', consultationFee: 500, isAvailable: true },
    { name: 'Dr. Meera Patel', specialization: 'Dermatology', consultationFee: 400, isAvailable: true },
    { name: 'Dr. Karan Mehta', specialization: 'Orthopedics', consultationFee: 650, isAvailable: false }
  ];
  for (const data of doctors) {
    await Doctor.findOneAndUpdate({ name: data.name }, data, { upsert: true, setDefaultsOnInsert: true, new: true });
  }
  const doctorUserPassword = await bcrypt.hash('doctor123', 10);
  await User.findOneAndUpdate(
    { email: 'doctor@medislot.test' },
    { name: 'Dr. Aarav Shah', email: 'doctor@medislot.test', password: doctorUserPassword, phone: '9876543210', role: 'doctor' },
    { upsert: true, setDefaultsOnInsert: true }
  );
  console.log('Seeded 3 doctors and doctor login doctor@medislot.test / doctor123');
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});

