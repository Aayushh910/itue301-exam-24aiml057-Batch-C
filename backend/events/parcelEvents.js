import { EventEmitter } from 'events';

class ParcelEventEmitter extends EventEmitter {}

export const PARCEL_BOOKED_EVENT = 'parcel-booked';

// Shared singleton EventEmitter instance across the application
const parcelEmitter = new ParcelEventEmitter();

export default parcelEmitter;
