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

export function sanitizeMongoUri(raw = '') {
  let clean = String(raw || '').trim();
  const stripWrappers = (str) =>
    str
      .trim()
      .replace(/^['"`]+|['"`]+$/g, '')
      .trim();

  clean = stripWrappers(clean);

  // Strip Markdown link wrapper if accidentally pasted (e.g., [url](url))
  const mdMatch = clean.match(/^\[[^\]]*\]\(([^)]+)\)$/);
  if (mdMatch?.[1]) {
    clean = stripWrappers(mdMatch[1]);
  }

  // Strip accidental key= prefix (e.g., MONGODB_URI=mongodb+srv://...)
  if (/^MONGODB_URI\s*=/i.test(clean)) {
    clean = stripWrappers(clean.replace(/^MONGODB_URI\s*=/i, ''));
  }

  // Re-check Markdown link in case key= wrapped a Markdown link
  const mdAfterKey = clean.match(/^\[[^\]]*\]\(([^)]+)\)$/);
  if (mdAfterKey?.[1]) {
    clean = stripWrappers(mdAfterKey[1]);
  }

  return clean;
}

export function getSafeUriDiagnostics(raw = env.mongoUri) {
  const sanitized = sanitizeMongoUri(raw);
  const schemeEnd = sanitized.indexOf('://');
  // Only reveal up to the scheme delimiter (never username/password/host)
  const uriStartsWith =
    schemeEnd !== -1 && schemeEnd <= 14
      ? sanitized.slice(0, schemeEnd + 3)
      : sanitized.slice(0, 14).replace(/\/\/.*$/, '//');
  return {
    uriLength: sanitized.length,
    uriStartsWith,
  };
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

  const targetUri = sanitizeMongoUri(uri || env.mongoUri);
  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = Promise.resolve()
      .then(() =>
        mongoose.connect(targetUri, {
          maxPoolSize: 10,
          serverSelectionTimeoutMS: 5000,
          connectTimeoutMS: 5000,
          socketTimeoutMS: 20000,
        })
      )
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
