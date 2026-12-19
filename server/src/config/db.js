import mongoose from 'mongoose';
import { env } from './env.js';

const CACHE_KEY = '__rrMongooseCache';
const cached =
  globalThis[CACHE_KEY] ||
  (globalThis[CACHE_KEY] = {
    conn: null,
    promise: null,
  });

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDbStateLabel(readyState = mongoose.connection.readyState) {
  return READY_STATE_LABELS[readyState] || 'unknown';
}

export function sanitizeErrorMessage(message = '') {
  return String(message)
    .replace(/(mongodb(?:\+srv)?:\/\/)([^@\s]+)@/gi, '$1***:***@')
    .slice(0, 240);
}

export async function connectDB(uri) {
  if (mongoose.connection.readyState === 1) {
    cached.conn = mongoose.connection;
    return cached.conn;
  }

  const targetUri = uri || env.mongoUri;
  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(targetUri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        socketTimeoutMS: 20000,
      })
      .then((m) => {
        cached.conn = m.connection;
        return cached.conn;
      })
      .catch((err) => {
        cached.conn = null;
        cached.promise = null;
        console.error('[DB] Connection failed:', {
          name: err?.name || 'DatabaseError',
          code: err?.code ?? null,
          message: sanitizeErrorMessage(err?.message),
        });
        throw err;
      });
  }

  return cached.promise;
}

export async function disconnectDB() {
  cached.conn = null;
  cached.promise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
