import Hub from '../models/Hub.js';
import {
  getCachedHubs,
  invalidateHubsCache,
  setCachedHubs,
} from '../utils/cacheService.js';

const PINCODE_REGEX = /^\d{6}$/;

export const getHubs = async (req, res, next) => {
  try {
    const cachedHubs = getCachedHubs();
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        hubs: cachedHubs,
      });
    }

    const hubs = await Hub.find()
      .select('_id name city pincode isOperational createdAt updatedAt')
      .sort({ city: 1, name: 1 })
      .lean();

    setCachedHubs(hubs);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      hubs,
    });
  } catch (err) {
    return next(err);
  }
};

export const createHub = async (req, res, next) => {
  try {
    const { name, city, pincode, isOperational } = req.body;

    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedCity = typeof city === 'string' ? city.trim() : '';
    const trimmedPincode = typeof pincode === 'string' ? pincode.trim() : '';

    if (!trimmedName || !trimmedCity || !PINCODE_REGEX.test(trimmedPincode)) {
      const error = new Error('Valid hub name, city, and 6-digit pincode are required.');
      error.statusCode = 400;
      return next(error);
    }

    const existing = await Hub.findOne({ name: trimmedName, pincode: trimmedPincode });
    if (existing) {
      const error = new Error('A hub with this name and pincode already exists.');
      error.statusCode = 409;
      return next(error);
    }

    const hub = await Hub.create({
      name: trimmedName,
      city: trimmedCity,
      pincode: trimmedPincode,
      isOperational: typeof isOperational === 'boolean' ? isOperational : true,
    });

    invalidateHubsCache();

    return res.status(201).json({
      success: true,
      hub,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateHub = async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      const error = new Error('Hub not found.');
      error.statusCode = 404;
      return next(error);
    }

    const { isOperational, name, city, pincode } = req.body;

    if (req.user?.role === 'agent') {
      if (typeof isOperational !== 'boolean') {
        const error = new Error('isOperational must be provided as a boolean.');
        error.statusCode = 400;
        return next(error);
      }
      hub.isOperational = isOperational;
    } else {
      let hasUpdates = false;

      if (name !== undefined) {
        const trimmedName = typeof name === 'string' ? name.trim() : '';
        if (!trimmedName) {
          const error = new Error('Hub name cannot be empty.');
          error.statusCode = 400;
          return next(error);
        }
        hub.name = trimmedName;
        hasUpdates = true;
      }

      if (city !== undefined) {
        const trimmedCity = typeof city === 'string' ? city.trim() : '';
        if (!trimmedCity) {
          const error = new Error('City cannot be empty.');
          error.statusCode = 400;
          return next(error);
        }
        hub.city = trimmedCity;
        hasUpdates = true;
      }

      if (pincode !== undefined) {
        const trimmedPincode = typeof pincode === 'string' ? pincode.trim() : '';
        if (!PINCODE_REGEX.test(trimmedPincode)) {
          const error = new Error('Pincode must be a valid 6-digit number.');
          error.statusCode = 400;
          return next(error);
        }
        hub.pincode = trimmedPincode;
        hasUpdates = true;
      }

      if (isOperational !== undefined) {
        if (typeof isOperational !== 'boolean') {
          const error = new Error('isOperational must be a boolean.');
          error.statusCode = 400;
          return next(error);
        }
        hub.isOperational = isOperational;
        hasUpdates = true;
      }

      if (!hasUpdates) {
        const error = new Error('Provide at least one hub field to update.');
        error.statusCode = 400;
        return next(error);
      }
    }

    await hub.save();
    invalidateHubsCache();

    return res.status(200).json({
      success: true,
      hub,
    });
  } catch (err) {
    return next(err);
  }
};
