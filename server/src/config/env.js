import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const cleanEnv = (val = '') => String(val).trim().replace(/^['"]|['"]$/g, '');

const isProd = process.env.NODE_ENV === 'production';
const isVercel = process.env.VERCEL === '1';
const rawMongoUri = cleanEnv(process.env.MONGODB_URI);
const rawJwtSecret = cleanEnv(process.env.JWT_SECRET);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  isVercel,
  mongoUri: rawMongoUri || 'mongodb://127.0.0.1:27017/rashtrareport',
  jwtSecret: rawJwtSecret || 'rashtrareport-dev-fallback-secret-key-2026',
  hasValidProdConfig: !isProd || (Boolean(rawMongoUri) && rawJwtSecret.length >= 24),
  clientUrl: cleanEnv(process.env.CLIENT_URL) || 'http://localhost:5173',
  vercelUrl: process.env.VERCEL_URL ? `https://${cleanEnv(process.env.VERCEL_URL)}` : '',
  cookieSameSite: cleanEnv(process.env.COOKIE_SAME_SITE) || (isProd && isVercel ? 'none' : 'lax'),
  cronSecret: cleanEnv(process.env.CRON_SECRET),
  cloudinary: {
    cloudName: cleanEnv(process.env.CLOUDINARY_CLOUD_NAME),
    apiKey: cleanEnv(process.env.CLOUDINARY_API_KEY),
    apiSecret: cleanEnv(process.env.CLOUDINARY_API_SECRET),
  },
  geminiApiKey: cleanEnv(process.env.GEMINI_API_KEY),
  geminiModel: cleanEnv(process.env.GEMINI_MODEL) || 'gemini-2.0-flash',
  newsdataApiKey: cleanEnv(process.env.NEWSDATA_API_KEY),
};
