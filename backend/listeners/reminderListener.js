const { setTimeout: delay } = require('timers/promises');
const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start ${new Date().toISOString()} ${appointmentNo}`);
    await delay(2000); // simulated SMS gateway call; does not block the event loop
    console.log(
      `[REMINDER] done ${new Date().toISOString()} ${appointmentNo}: SMS for ${doctorName} on ${date} at ${timeSlot}`
    );
  } catch (err) {
    // Caught here so a failed reminder can never crash the server.
    console.error(`[REMINDER] failed ${appointmentNo}: ${err.message}`);
  }
});
