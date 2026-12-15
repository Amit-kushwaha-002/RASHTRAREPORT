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

export function setAuthCookies(res, user) {
  const token = signAuthToken(user);
  const csrfToken = generateCsrfToken();

  const common = {
    secure: env.isProd,
    sameSite: env.isProd && env.cookieSameSite === 'none' ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };

  res.cookie(AUTH_COOKIE_NAME, token, { ...common, httpOnly: true });
  res.cookie(CSRF_COOKIE_NAME, csrfToken, { ...common, httpOnly: false });
  return csrfToken;
}

export function clearAuthCookies(res) {
  const opts = {
    secure: env.isProd,
    sameSite: env.isProd && env.cookieSameSite === 'none' ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(AUTH_COOKIE_NAME, { ...opts, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...opts, httpOnly: false });
}
