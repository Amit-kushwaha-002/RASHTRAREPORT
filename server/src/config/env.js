import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';

if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24)) {
  throw new Error('FATAL: JWT_SECRET must be set (at least 24 characters) in production.');
}

if (isProd && !process.env.MONGODB_URI) {
  throw new Error('FATAL: MONGODB_URI must be set in production.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rashtrareport',
  jwtSecret: process.env.JWT_SECRET || 'rashtrareport-dev-fallback-secret-key-2026',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  cookieSameSite: process.env.COOKIE_SAME_SITE || 'lax',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  newsdataApiKey: process.env.NEWSDATA_API_KEY || '',
};
