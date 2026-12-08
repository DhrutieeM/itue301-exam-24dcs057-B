const express = require('express');
const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const doctorCache = new NodeCache({ stdTTL: 60, checkperiod: 20 });
const CACHE_KEY = 'doctors:all';

router.get('/', async (req, res, next) => {
  try {
    const cached = doctorCache.get(CACHE_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, data: cached });
    }
    const doctors = await Doctor.find().sort({ name: 1 });
    doctorCache.set(CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');
    res.status(200).json({ success: true, data: doctors });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    doctorCache.del(CACHE_KEY);
    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

