import mongoose from 'mongoose';

/**
 * Establishes a connection to MongoDB using the configured MONGODB_URI.
 * Kept separate from Express server initialization for clean separation of concerns.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

export default connectDB;
