const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    console.log(`[REMINDER] start ${new Date().toISOString()} ${payload.appointmentNo}`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(`[REMINDER] done ${new Date().toISOString()} ${payload.appointmentNo}`);
  } catch (error) {
    console.error('[REMINDER] listener error', error.message);
  }
});

