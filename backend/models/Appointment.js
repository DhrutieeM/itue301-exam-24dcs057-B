const mongoose = require('mongoose');

const allowedSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const appointmentStatuses = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

const appointmentSchema = new mongoose.Schema({
  appointmentNo: { type: String, required: true, unique: true },
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  timeSlot: { type: String, enum: allowedSlots, required: true },
  visitType: { type: String, enum: ['in-person', 'video'], default: 'in-person' },
  fee: { type: Number, required: true, min: 0 },
  status: { type: String, enum: appointmentStatuses, default: 'booked' },
  activeSlot: { type: String, default: undefined }
}, { timestamps: true });

appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
appointmentSchema.index({ patientId: 1, date: -1 });
appointmentSchema.index({ activeSlot: 1 }, { unique: true, sparse: true });
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    name: 'active_appointment_slot',
    unique: true,
    partialFilterExpression: {
      status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] }
    }
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.allowedSlots = allowedSlots;

