import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Customer from '../models/Customer.js';

dotenv.config();

const provisionStaffAccount = async ({ name, email, phone, password, role }) => {
  if (!email || !password) {
    console.log(`Skipping ${role} provisioning: missing ${role.toUpperCase()} email or password env vars.`);
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await Customer.findOne({ email: normalizedEmail });

  if (existing) {
    // Do not overwrite existing account passwords unexpectedly
    console.log(
      `Account already exists for ${normalizedEmail} (role: ${existing.role}). Password preserved.`
    );
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await Customer.create({
    name: (name || `SwiftParcel ${role}`).trim(),
    email: normalizedEmail,
    phone: (phone || '+919800000000').trim(),
    password: hashedPassword,
    role,
  });

  console.log(`Provisioned ${role} account for ${normalizedEmail}.`);
};

const seedStaff = async () => {
  try {
    await connectDB();

    await provisionStaffAccount({
      name: process.env.SEED_AGENT_NAME,
      email: process.env.SEED_AGENT_EMAIL,
      phone: process.env.SEED_AGENT_PHONE,
      password: process.env.SEED_AGENT_PASSWORD,
      role: 'agent',
    });

    await provisionStaffAccount({
      name: process.env.SEED_ADMIN_NAME,
      email: process.env.SEED_ADMIN_EMAIL,
      phone: process.env.SEED_ADMIN_PHONE,
      password: process.env.SEED_ADMIN_PASSWORD,
      role: 'admin',
    });
  } catch (error) {
    console.error('Error provisioning staff accounts:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedStaff();
