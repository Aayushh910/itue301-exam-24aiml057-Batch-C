import parcelEmitter, { PARCEL_BOOKED_EVENT } from '../events/parcelEvents.js';

const SMS_DELAY_MS = 2000;
let listenersRegistered = false;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const handleParcelBooked = (payload) => {
  // Defer execution to the next event loop tick so the HTTP 201 response finishes first
  setImmediate(async () => {
    const trackingId = payload?.trackingId || 'UNKNOWN';
    const destinationCity = payload?.destinationCity || 'UNKNOWN';

    try {
      const startTime = new Date().toISOString();
      console.log(`[NOTIFY] Started | Tracking: ${trackingId} | Time: ${startTime}`);

      // Simulate asynchronous SMS notification delivery (2 seconds)
      await delay(SMS_DELAY_MS);

      console.log(`[NOTIFY] SMS sent | Destination: ${destinationCity}`);

      const completedTime = new Date().toISOString();
      console.log(`[NOTIFY] Completed | Tracking: ${trackingId} | Time: ${completedTime}`);
    } catch (error) {
      console.error(
        `[NOTIFY] Failed | Tracking: ${trackingId} | Error: ${error?.message || 'Unknown error'}`
      );
    }
  });
};

export const registerParcelListeners = () => {
  if (listenersRegistered || parcelEmitter.listenerCount(PARCEL_BOOKED_EVENT) > 0) {
    return;
  }

  parcelEmitter.on(PARCEL_BOOKED_EVENT, handleParcelBooked);
  listenersRegistered = true;
};
