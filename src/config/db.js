import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

const redactMongoUri = (value = '') =>
  String(value).replace(/(mongodb(?:\+srv)?:\/\/)([^@\s]+)@/gi, '$1<redacted>@');

export const getMongoStartupErrorMessage = (err) => {
  const raw = err?.message || String(err || 'Unknown MongoDB error');
  return redactMongoUri(raw);
};

export const connectDB = async () => {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured');
  }

  mongoose.connection.on('connected', () => {
    console.log('MongoDB connected');
  });

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', getMongoStartupErrorMessage(err));
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  const connectTimeoutMs = Number(process.env.MONGODB_CONNECT_TIMEOUT_MS) || 10000;

  console.log('Connecting to MongoDB...');
  await mongoose.connect(env.MONGODB_URI, {
    autoIndex: env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: connectTimeoutMs,
  });

  return mongoose.connection;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
