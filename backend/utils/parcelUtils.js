import crypto from 'crypto';

export const ALLOWED_STATUS_TRANSITIONS = {
  booked: 'in_transit',
  in_transit: 'out_for_delivery',
  out_for_delivery: 'delivered',
};

export const FINAL_PARCEL_STATUSES = ['delivered', 'cancelled'];

export const VALID_PARCEL_STATUSES = [
  'booked',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export const calculateParcelCharge = (weightKg, serviceType) => {
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round((50 + 20 * Number(weightKg)) * multiplier);
};

export const generateTrackingId = () => {
  const randomCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SP-${randomCode}`;
};
