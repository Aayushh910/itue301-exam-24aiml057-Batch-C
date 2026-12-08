import jwt from 'jsonwebtoken';
import Customer from '../models/Customer.js';

/**
 * Verifies the Bearer JWT and attaches the authenticated user's ID and role to req.user.
 */
export const authGuard = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const error = new Error('Authentication required. Provide a valid Bearer token.');
      error.statusCode = 401;
      return next(error);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      const error = new Error('Authentication token is missing.');
      error.statusCode = 401;
      return next(error);
    }

    if (!process.env.JWT_SECRET) {
      const error = new Error('JWT_SECRET is not configured on the server.');
      error.statusCode = 500;
      return next(error);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.id) {
      const error = new Error('Invalid authentication token payload.');
      error.statusCode = 401;
      return next(error);
    }

    const user = await Customer.findById(decoded.id).select('_id role name email');
    if (!user) {
      const error = new Error('Authenticated account no longer exists.');
      error.statusCode = 401;
      return next(error);
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
      name: user.name,
      email: user.email,
    };

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      const error = new Error('Session expired. Please sign in again.');
      error.statusCode = 401;
      return next(error);
    }
    if (err.name === 'JsonWebTokenError') {
      const error = new Error('Invalid authentication token.');
      error.statusCode = 401;
      return next(error);
    }
    return next(err);
  }
};

/**
 * Role-based authorization middleware.
 * Ensures req.user.role matches one of the permitted roles.
 */
export const authorize = (...permittedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      const error = new Error('Authentication required.');
      error.statusCode = 401;
      return next(error);
    }

    if (!permittedRoles.includes(req.user.role)) {
      const error = new Error('Access denied. Insufficient permissions for this operation.');
      error.statusCode = 403;
      return next(error);
    }

    return next();
  };
};
