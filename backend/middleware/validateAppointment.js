const mongoose = require('mongoose');
const { allowedSlots } = require('../models/Appointment');

module.exports = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;
  if (!mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'doctorId must be a valid ObjectId' });
  }
  const appointmentDate = new Date(date);
  if (Number.isNaN(appointmentDate.getTime())) {
    return res.status(400).json({ success: false, message: 'Date is invalid' });
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  appointmentDate.setHours(0, 0, 0, 0);
  if (appointmentDate < today) {
    return res.status(400).json({ success: false, message: 'Date cannot be in the past' });
  }
  if (!allowedSlots.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: 'Invalid time slot' });
  }
  if (!['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({ success: false, message: 'Invalid visit type' });
  }
  req.body.date = appointmentDate;
  next();
};

