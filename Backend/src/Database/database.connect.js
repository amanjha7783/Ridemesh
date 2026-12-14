import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

const ConnectDB = async (uri = process.env.MONGO_URI) => {
  try {
    await mongoose.connect(uri, {
      maxPoolSize: 20,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 10_000,
    });
    logger.info('MongoDB connected');
  } catch (error) {
    logger.error('MongoDB connection failed', { error });
    throw error;
  }
};

export { ConnectDB };
