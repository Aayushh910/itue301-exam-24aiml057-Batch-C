import mongoose from 'mongoose';

/**
 * Validates that the specified route parameter is a valid MongoDB ObjectId.
 */
const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      const error = new Error(`Invalid ${paramName} format.`);
      error.statusCode = 400;
      return next(error);
    }
    return next();
  };
};

export default validateObjectId;
