import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';
const isVercel = process.env.VERCEL === '1';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  isVercel,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rashtrareport',
  jwtSecret: process.env.JWT_SECRET || 'rashtrareport-dev-fallback-secret-key-2026',
  hasValidProdConfig:
    !isProd ||
    (Boolean(process.env.MONGODB_URI) &&
      Boolean(process.env.JWT_SECRET) &&
      process.env.JWT_SECRET.length >= 24),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  vercelUrl: process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  cookieSameSite: process.env.COOKIE_SAME_SITE || (isProd && isVercel ? 'none' : 'lax'),
  cronSecret: process.env.CRON_SECRET || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  newsdataApiKey: process.env.NEWSDATA_API_KEY || '',
};
