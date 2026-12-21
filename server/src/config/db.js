import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    state: READY_STATE_LABELS[readyState] || 'unknown',
    readyState,
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
}

export async function connectDB() {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is not configured in environment variables.');
  }

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 3000,
      connectTimeoutMS: 3000,
    });
    console.log(
      `[NirogSetu DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
    );
    return conn;
  } catch (error) {
    console.error(`[NirogSetu DB] MongoDB connection failed: ${error.message}`);
    if (env.mongoRequired) {
      throw error;
    }
    console.warn(
      '[NirogSetu DB] Continuing startup without active MongoDB connection (set MONGO_REQUIRED=true to fail fast).'
    );
    return null;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
