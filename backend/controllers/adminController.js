import bcrypt from 'bcrypt';
import Customer from '../models/Customer.js';
import Hub from '../models/Hub.js';
import Parcel from '../models/Parcel.js';
import { VALID_PARCEL_STATUSES } from '../utils/parcelUtils.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

const parsePagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getStats = async (req, res, next) => {
  try {
    const [
      totalCustomers,
      totalAgents,
      totalParcels,
      deliveredParcels,
      inTransitParcels,
      totalHubs,
      operationalHubs,
      nonOperationalHubs,
    ] = await Promise.all([
      Customer.countDocuments({ role: 'customer' }),
      Customer.countDocuments({ role: 'agent' }),
      Parcel.countDocuments(),
      Parcel.countDocuments({ status: 'delivered' }),
      Parcel.countDocuments({ status: 'in_transit' }),
      Hub.countDocuments(),
      Hub.countDocuments({ isOperational: true }),
      Hub.countDocuments({ isOperational: false }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalCustomers,
        totalAgents,
        totalParcels,
        deliveredParcels,
        inTransitParcels,
        totalHubs,
        operationalHubs,
        nonOperationalHubs,
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const getCustomers = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const filter = { role: 'customer' };
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [customers, total] = await Promise.all([
      Customer.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Customer.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      customers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findOne({ _id: req.params.id, role: 'customer' }).select(
      '-password'
    );

    if (!customer) {
      const error = new Error('Customer account not found.');
      error.statusCode = 404;
      return next(error);
    }

    const parcels = await Parcel.find({ customerId: customer._id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city pincode');

    return res.status(200).json({
      success: true,
      customer,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
};

export const getAgents = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const filter = { role: 'agent' };
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [agents, total] = await Promise.all([
      Customer.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Customer.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      agents,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const createAgent = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';

    if (!trimmedName || trimmedName.length < 2) {
      const error = new Error('Agent full name is required and must be at least 2 characters.');
      error.statusCode = 400;
      return next(error);
    }

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      const error = new Error('Please provide a valid agent email address.');
      error.statusCode = 400;
      return next(error);
    }

    if (!trimmedPhone || !PHONE_REGEX.test(trimmedPhone)) {
      const error = new Error('Please provide a valid phone number.');
      error.statusCode = 400;
      return next(error);
    }

    if (typeof password !== 'string' || password.length < 6) {
      const error = new Error('Agent password is required and must be at least 6 characters.');
      error.statusCode = 400;
      return next(error);
    }

    const existing = await Customer.findOne({ email: normalizedEmail });
    if (existing) {
      const error = new Error('An account with this email address already exists.');
      error.statusCode = 409;
      return next(error);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const agent = await Customer.create({
      name: trimmedName,
      email: normalizedEmail,
      phone: trimmedPhone,
      password: hashedPassword,
      role: 'agent',
    });

    return res.status(201).json({
      success: true,
      agent: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        role: agent.role,
        createdAt: agent.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const getAdminParcels = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const filter = {};
    if (status && status !== 'all') {
      if (!VALID_PARCEL_STATUSES.includes(status)) {
        const error = new Error('Invalid status filter.');
        error.statusCode = 400;
        return next(error);
      }
      filter.status = status;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ trackingId: regex }, { destinationCity: regex }];
    }

    const [parcels, total] = await Promise.all([
      Parcel.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('customerId', 'name email phone')
        .populate('originHubId', 'name city pincode isOperational'),
      Parcel.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      parcels,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const getAdminParcelById = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id)
      .populate('customerId', 'name email phone')
      .populate('originHubId', 'name city pincode isOperational');

    if (!parcel) {
      const error = new Error('Parcel not found.');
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
