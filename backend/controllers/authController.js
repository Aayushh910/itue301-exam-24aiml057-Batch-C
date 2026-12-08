import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import Customer from '../models/Customer.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

const signAccessToken = (user) => {
  if (!process.env.JWT_SECRET) {
    const error = new Error('JWT_SECRET is not configured on the server.');
    error.statusCode = 500;
    throw error;
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h',
    }
  );
};

const formatAuthUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});

export const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';

    if (!trimmedName || trimmedName.length < 2) {
      const error = new Error('Full name is required and must be at least 2 characters.');
      error.statusCode = 400;
      return next(error);
    }

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      const error = new Error('Please provide a valid email address.');
      error.statusCode = 400;
      return next(error);
    }

    if (!trimmedPhone || !PHONE_REGEX.test(trimmedPhone)) {
      const error = new Error('Please provide a valid phone number.');
      error.statusCode = 400;
      return next(error);
    }

    if (typeof password !== 'string' || password.length < 6) {
      const error = new Error('Password is required and must be at least 6 characters.');
      error.statusCode = 400;
      return next(error);
    }

    const existingCustomer = await Customer.findOne({ email: normalizedEmail });
    if (existingCustomer) {
      const error = new Error('An account with this email address already exists.');
      error.statusCode = 409;
      return next(error);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Public registration must always assign the customer role
    const customer = await Customer.create({
      name: trimmedName,
      email: normalizedEmail,
      phone: trimmedPhone,
      password: hashedPassword,
      role: 'customer',
    });

    const token = signAccessToken(customer);

    return res.status(201).json({
      success: true,
      token,
      user: formatAuthUser(customer),
    });
  } catch (err) {
    return next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail) || typeof password !== 'string' || !password) {
      const error = new Error('Valid email and password are required.');
      error.statusCode = 400;
      return next(error);
    }

    const customer = await Customer.findOne({ email: normalizedEmail }).select('+password');
    if (!customer) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      return next(error);
    }

    const isPasswordMatch = await bcrypt.compare(password, customer.password);
    if (!isPasswordMatch) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      return next(error);
    }

    const token = signAccessToken(customer);

    return res.status(200).json({
      success: true,
      token,
      user: formatAuthUser(customer),
    });
  } catch (err) {
    return next(err);
  }
};

export const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
};
