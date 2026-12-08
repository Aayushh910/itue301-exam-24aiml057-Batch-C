import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Hub from '../models/Hub.js';

dotenv.config();

const INITIAL_HUBS = [
  {
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Delhi NCR Logistics Hub',
    city: 'New Delhi',
    pincode: '110001',
    isOperational: true,
  },
  {
    name: 'Bengaluru Tech Park Hub',
    city: 'Bengaluru',
    pincode: '560001',
    isOperational: true,
  },
  {
    name: 'Chennai Port Dispatch Hub',
    city: 'Chennai',
    pincode: '600001',
    isOperational: false,
  },
];

const seedHubs = async () => {
  try {
    await connectDB();

    let insertedCount = 0;
    let existingCount = 0;

    for (const hub of INITIAL_HUBS) {
      const result = await Hub.updateOne(
        { name: hub.name, pincode: hub.pincode },
        { $setOnInsert: hub },
        { upsert: true }
      );

      if (result.upsertedCount > 0) {
        insertedCount += 1;
      } else {
        existingCount += 1;
      }
    }

    console.log(
      `Hub seeding complete. Inserted: ${insertedCount}, Already existing: ${existingCount}`
    );
  } catch (error) {
    console.error('Error seeding hubs:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedHubs();
