import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'rr_token';
export const CSRF_COOKIE_NAME = 'rr_csrf';

export function signAuthToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role },
    env.jwtSecret,
    { expiresIn: '7d' }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function generateCsrfToken() {
  return crypto.randomBytes(24).toString('hex');
}

export function getCookieOptions({ httpOnly, includeMaxAge = true } = {}) {
  const normalizedSameSite = ['lax', 'strict', 'none'].includes(env.cookieSameSite)
    ? env.cookieSameSite
    : 'lax';
  const sameSite = env.isProd ? normalizedSameSite : 'lax';
  const options = {
    secure: env.isProd,
    sameSite: !env.isProd && sameSite === 'none' ? 'lax' : sameSite,
    path: '/',
    httpOnly: Boolean(httpOnly),
  };
  if (includeMaxAge) {
    options.maxAge = 7 * 24 * 60 * 60 * 1000;
  }
  return options;
}

export function setAuthCookies(res, user) {
  const token = signAuthToken(user);
  const csrfToken = generateCsrfToken();

  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions({ httpOnly: true }));
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCookieOptions({ httpOnly: false }));
  return csrfToken;
}

export function clearAuthCookies(res) {
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions({ httpOnly: true, includeMaxAge: false }));
  res.clearCookie(CSRF_COOKIE_NAME, getCookieOptions({ httpOnly: false, includeMaxAge: false }));
}
