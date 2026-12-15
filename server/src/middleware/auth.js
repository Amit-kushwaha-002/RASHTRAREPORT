import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME, verifyAuthToken } from '../utils/tokens.js';

export async function optionalAuth(req, _res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) return next();
    const payload = verifyAuthToken(token);
    const user = await User.findById(payload.sub);
    if (user) {
      req.user = user;
    }
  } catch {
    // Invalid/expired token treated as anonymous for optionalAuth
  }
  return next();
}

export async function requireAuth(req, _res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    return next(new ApiError(401, 'Authentication required'));
  }
  try {
    const payload = verifyAuthToken(token);
    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new ApiError(401, 'Session invalid or user no longer exists'));
    }
    req.user = user;
    return next();
  } catch {
    return next(new ApiError(401, 'Invalid or expired authentication session'));
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    return next();
  };
}

export function verifyCsrf(req, _res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) return next();

  // Only enforce double-submit CSRF when an authenticated cookie session is present
  const authCookie = req.cookies?.[AUTH_COOKIE_NAME];
  if (!authCookie) return next();

  const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfHeader = req.get('x-csrf-token');
  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }
  return next();
}
