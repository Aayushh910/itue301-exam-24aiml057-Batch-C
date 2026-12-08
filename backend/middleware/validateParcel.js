import mongoose from 'mongoose';

/**
 * Validates incoming parcel booking payload before hitting the controller.
 */
const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  if (!originHubId || !mongoose.Types.ObjectId.isValid(originHubId)) {
    const error = new Error('A valid originHubId is required.');
    error.statusCode = 400;
    return next(error);
  }

  const trimmedCity = typeof destinationCity === 'string' ? destinationCity.trim() : '';
  if (!trimmedCity || trimmedCity.length < 2) {
    const error = new Error('Destination city is required and must be at least 2 characters.');
    error.statusCode = 400;
    return next(error);
  }

  const parsedWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    !Number.isFinite(parsedWeight) ||
    parsedWeight < 0.1 ||
    parsedWeight > 30
  ) {
    const error = new Error('Parcel weight must be a number between 0.1 and 30 kg.');
    error.statusCode = 400;
    return next(error);
  }

  const resolvedServiceType = serviceType === undefined ? 'standard' : serviceType;
  if (resolvedServiceType !== 'standard' && resolvedServiceType !== 'express') {
    const error = new Error('Service type must be either "standard" or "express".');
    error.statusCode = 400;
    return next(error);
  }

  req.body.destinationCity = trimmedCity;
  req.body.weightKg = parsedWeight;
  req.body.serviceType = resolvedServiceType;

  return next();
};

export default validateParcel;
