import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { connectDB, getDbStateLabel, sanitizeErrorMessage } from './config/db.js';
import { env } from './config/env.js';
import { verifyCsrf } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { globalLimiter } from './middleware/rateLimiters.js';
import { noSqlSanitize } from './middleware/security.js';
import { getSitemapXml } from './controllers/otherController.js';
import apiRoutes from './routes/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../uploads');

async function ensureDbConnected(req, res, next) {
  // Let /api/health always run getHealth so it can inspect and report DB state cleanly
  if (req.path === '/health') {
    return next();
  }
  if (env.isProd && !env.hasValidProdConfig) {
    console.error('[Startup] Incomplete production environment configuration:', {
      hasMongoUri: Boolean(process.env.MONGODB_URI),
      jwtSecretLength: (process.env.JWT_SECRET || '').trim().length,
    });
    return res.status(503).json({
      success: false,
      message:
        'Server production environment is incomplete. Set MONGODB_URI and JWT_SECRET (24+ chars).',
      dbState: getDbStateLabel(),
      errorType: 'EnvConfigError',
    });
  }
  try {
    await connectDB();
    return next();
  } catch (err) {
    console.error('[API] Database middleware connection error:', {
      path: req.originalUrl,
      name: err?.name || 'DatabaseError',
      code: err?.code ?? null,
      message: sanitizeErrorMessage(err?.message),
    });
    return res.status(503).json({
      success: false,
      message: 'Database connection unavailable',
      dbState: getDbStateLabel(),
      errorType: err?.name || 'DatabaseError',
    });
  }
}

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = Array.from(
    new Set([
      ...env.clientUrl
        .split(',')
        .map((o) =>
          o
            .trim()
            .replace(/^\[[^\]]*\]\(([^)]+)\)$/, '$1')
            .replace(/\/+$/, '')
        )
        .filter(Boolean),
      ...(env.vercelUrl ? [env.vercelUrl.replace(/\/+$/, '')] : []),
      'https://rashtrareport-client-sable.vercel.app',
      'http://localhost:5173',
      'http://localhost:3000',
      'http://127.0.0.1:5173',
    ])
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        if (env.isVercel && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Authorization'],
      optionsSuccessStatus: 204,
    })
  );

  app.use(globalLimiter);
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(noSqlSanitize);
  app.use(verifyCsrf);

  if (!env.isVercel) {
    app.use('/uploads', express.static(uploadsDir));
  }
  app.get('/', (_req, res) => {
    res.json({
      service: 'RASHTRAREPORT API',
      status: 'ok',
      health: '/api/health',
      sitemap: '/sitemap.xml',
    });
  });
  app.get('/sitemap.xml', ensureDbConnected, getSitemapXml);
  app.use('/api', ensureDbConnected, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
