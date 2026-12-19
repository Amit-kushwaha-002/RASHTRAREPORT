import { sanitizeErrorMessage } from '../config/db.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || undefined;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier format';
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    message = `Duplicate value for ${field}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors || {})[0]?.message || 'Validation error';
  }

  if (statusCode >= 500) {
    console.error('[API Error]', {
      method: req?.method,
      path: req?.originalUrl,
      statusCode,
      name: err?.name || 'Error',
      code: err?.code ?? null,
      message: sanitizeErrorMessage(err?.message),
    });
  }

  if (statusCode === 500 && env.isProd) {
    message = 'Internal server error';
    details = undefined;
  }

  res.status(statusCode).json({
    success: false,
    message,
    errorType: err?.name || 'Error',
    ...(details ? { details } : {}),
  });
}
