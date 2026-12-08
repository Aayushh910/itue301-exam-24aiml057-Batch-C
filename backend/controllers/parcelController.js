import mongoose from 'mongoose';
import Hub from '../models/Hub.js';
import Parcel from '../models/Parcel.js';
import parcelEmitter, { PARCEL_BOOKED_EVENT } from '../events/parcelEvents.js';
import {
  ALLOWED_STATUS_TRANSITIONS,
  FINAL_PARCEL_STATUSES,
  VALID_PARCEL_STATUSES,
  calculateParcelCharge,
  generateTrackingId,
} from '../utils/parcelUtils.js';

const MAX_TRACKING_RETRIES = 5;

export const createParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const originHub = await Hub.findById(originHubId);
    if (!originHub) {
      const error = new Error('Selected origin hub does not exist.');
      error.statusCode = 404;
      return next(error);
    }

    if (!originHub.isOperational) {
      const error = new Error('Selected origin hub is currently non-operational.');
      error.statusCode = 400;
      return next(error);
    }

    const charge = calculateParcelCharge(weightKg, serviceType);

    let savedParcel = null;
    for (let attempt = 0; attempt < MAX_TRACKING_RETRIES; attempt += 1) {
      const trackingId = generateTrackingId();
      try {
        savedParcel = await Parcel.create({
          trackingId,
          customerId: req.user.id,
          originHubId: originHub._id,
          destinationCity,
          weightKg,
          serviceType,
          charge,
          status: 'booked',
        });
        break;
      } catch (err) {
        const isTrackingCollision = err.code === 11000 && err.keyPattern?.trackingId;
        if (!isTrackingCollision || attempt === MAX_TRACKING_RETRIES - 1) {
          throw err;
        }
      }
    }

    await savedParcel.populate('originHubId', 'name city pincode isOperational');

    // Trigger asynchronous notification without blocking the HTTP 201 response
    parcelEmitter.emit(PARCEL_BOOKED_EVENT, {
      trackingId: savedParcel.trackingId,
      destinationCity: savedParcel.destinationCity,
      customerEmail: req.user.email,
    });

    return res.status(201).json({
      success: true,
      parcel: savedParcel,
    });
  } catch (err) {
    return next(err);
  }
};

export const getMyParcels = async (req, res, next) => {
  try {
    const query = { customerId: req.user.id };

    if (req.query.status && req.query.status !== 'all') {
      if (!VALID_PARCEL_STATUSES.includes(req.query.status)) {
        const error = new Error('Invalid status filter parameter.');
        error.statusCode = 400;
        return next(error);
      }
      query.status = req.query.status;
    }

    const parcels = await Parcel.find(query)
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city pincode isOperational');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
};

export const lookupParcelForAgent = async (req, res, next) => {
  try {
    const rawIdentifier = typeof req.params.identifier === 'string' ? req.params.identifier.trim() : '';
    if (!rawIdentifier) {
      const error = new Error('Tracking ID or Parcel ID is required.');
      error.statusCode = 400;
      return next(error);
    }

    const filter = mongoose.Types.ObjectId.isValid(rawIdentifier)
      ? { _id: rawIdentifier }
      : { trackingId: rawIdentifier.toUpperCase() };

    const parcel = await Parcel.findOne(filter)
      .populate('originHubId', 'name city pincode isOperational')
      .populate('customerId', 'name email phone');

    if (!parcel) {
      const error = new Error(`No parcel found matching "${rawIdentifier}".`);
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};

export const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      const error = new Error('Parcel not found.');
      error.statusCode = 404;
      return next(error);
    }

    if (parcel.customerId.toString() !== req.user.id) {
      const error = new Error('You do not have permission to cancel another customer parcel.');
      error.statusCode = 403;
      return next(error);
    }

    if (parcel.status !== 'booked') {
      const error = new Error(
        `Parcel cannot be cancelled because its current status is "${parcel.status}".`
      );
      error.statusCode = 400;
      return next(error);
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city pincode isOperational');

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateParcelStatus = async (req, res, next) => {
  try {
    const { status: requestedStatus } = req.body;

    if (!requestedStatus || !VALID_PARCEL_STATUSES.includes(requestedStatus)) {
      const error = new Error('A valid target parcel status is required.');
      error.statusCode = 400;
      return next(error);
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      const error = new Error('Parcel not found.');
      error.statusCode = 404;
      return next(error);
    }

    if (FINAL_PARCEL_STATUSES.includes(parcel.status)) {
      const error = new Error(
        `Parcel is already "${parcel.status}" and cannot transition further.`
      );
      error.statusCode = 400;
      return next(error);
    }

    const nextPermitted = ALLOWED_STATUS_TRANSITIONS[parcel.status];
    if (requestedStatus !== nextPermitted) {
      const error = new Error(
        `Invalid status transition from "${parcel.status}" to "${requestedStatus}". Next permitted status is "${nextPermitted}".`
      );
      error.statusCode = 400;
      return next(error);
    }

    parcel.status = requestedStatus;
    await parcel.save();
    await parcel.populate('originHubId', 'name city pincode isOperational');
    await parcel.populate('customerId', 'name email phone');

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};
