const mongoose = require('mongoose');
const { allowedSlots } = require('../models/Appointment');
const { normalizeUtcDate } = require('../utils/dateUtils');

module.exports = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;
  if (!mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'doctorId must be a valid ObjectId' });
  }
  let appointmentDate;
  try {
    appointmentDate = normalizeUtcDate(date);
  } catch (error) {
    return res.status(400).json({ success: false, message: 'Date is invalid' });
  }
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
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

