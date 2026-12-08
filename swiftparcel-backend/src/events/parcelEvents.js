const { EventEmitter } = require('events');

/**
 * ParcelEventEmitter — custom class extending Node.js EventEmitter.
 * A single shared instance is exported so all parts of the app
 * use the same emitter (listeners registered once at startup).
 *
 * Events:
 *   'parcel-booked'  → { trackingId, destinationCity, customerEmail }
 */
class ParcelEventEmitter extends EventEmitter {}

const parcelEvents = new ParcelEventEmitter();

module.exports = parcelEvents;
