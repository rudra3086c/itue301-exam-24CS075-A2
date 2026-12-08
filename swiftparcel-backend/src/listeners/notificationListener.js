const parcelEvents = require('../events/parcelEvents');

/** Simulated async delay */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Handle 'parcel-booked' events.
 * Simulates sending an SMS notification with a 2-second delay.
 * Errors are caught and logged — they must never crash the server.
 *
 * The API sends its 201 response BEFORE this handler completes,
 * so the requestLogger line for POST /parcels appears first in the log.
 */
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, customerEmail }) => {
  try {
    console.log(`[NOTIFY] start  ${new Date().toISOString()}  SMS → ${customerEmail}  parcel ${trackingId} → ${destinationCity}`);

    // Simulate 2-second SMS gateway latency
    await delay(2000);

    console.log(`[NOTIFY] done   ${new Date().toISOString()}  SMS sent for ${trackingId}`);
  } catch (err) {
    // Never let a notification failure crash the server
    console.error(`[NOTIFY] error  ${new Date().toISOString()}  ${err.message}`);
  }
});

console.log('[NOTIFY] notificationListener registered');
