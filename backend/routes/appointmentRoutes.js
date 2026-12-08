const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');
const { getUtcDateKey } = require('../utils/dateUtils');

const router = express.Router();

router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({ success: false, message: 'Doctor does not exist' });
    }
    if (!doctor.isAvailable) {
      return res.status(400).json({ success: false, message: 'Doctor is not available' });
    }
    const clash = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' }
    });
    if (clash) {
      return res.status(409).json({ success: false, message: 'This doctor and time slot is already booked' });
    }
    const fee = visitType === 'video'
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;
    const activeSlot = `${doctorId}|${getUtcDateKey(date)}|${timeSlot}`;
    let appointment;
    let appointmentNo;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      appointmentNo = attempt === 0
        ? `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`
        : `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}${attempt}`;
      try {
        appointment = await Appointment.create({
          appointmentNo,
          patientId: req.user.id,
          doctorId,
          date,
          timeSlot,
          visitType,
          fee,
          status: 'booked',
          activeSlot
        });
        break;
      } catch (error) {
        if (error.code === 11000) {
          const duplicateMessage = JSON.stringify(error.keyPattern || {});
          if (duplicateMessage.includes('appointmentNo')) {
            continue;
          }
          return res.status(409).json({
            success: false,
            message: 'This doctor and time slot is already booked'
          });
        }
        throw error;
      }
    }
    if (!appointment) {
      return res.status(409).json({
        success: false,
        message: 'Unable to generate a unique appointment number'
      });
    }
    const saved = await Appointment.findById(appointment._id).populate('doctorId', 'name specialization');
    appointmentEvents.emit('appointment-booked', {
      appointmentNo,
      doctorName: saved.doctorId.name,
      date: date.toISOString().slice(0, 10),
      timeSlot
    });
    res.status(201).json({ success: true, data: saved });
  } catch (error) {
    next(error);
  }
});

router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, timeSlot: 1 });
    res.status(200).json({ success: true, data: appointments });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/cancel', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own appointment' });
    }
    if (appointment.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
    }
    await Appointment.updateOne(
      { _id: appointment._id },
      { $set: { status: 'cancelled' }, $unset: { activeSlot: '' } }
    );
    const updated = await Appointment.findById(appointment._id).populate('doctorId', 'name specialization');
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    const nextStatus = {
      booked: 'checked-in',
      'checked-in': 'in-consultation',
      'in-consultation': 'completed'
    };
    const requestedStatus = req.body.status;
    if (requestedStatus && requestedStatus !== nextStatus[appointment.status]) {
      return res.status(400).json({
        success: false,
        message: 'Backward or skipped status transitions are not allowed'
      });
    }
    if (!nextStatus[appointment.status]) {
      return res.status(400).json({ success: false, message: 'Appointment cannot move forward from this status' });
    }
    appointment.status = nextStatus[appointment.status];
    if (appointment.status === 'completed') {
      await Appointment.updateOne(
        { _id: appointment._id },
        { $set: { status: 'completed' }, $unset: { activeSlot: '' } }
      );
    } else {
      await appointment.save();
    }
    const updated = await Appointment.findById(appointment._id).populate('doctorId', 'name specialization');
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

