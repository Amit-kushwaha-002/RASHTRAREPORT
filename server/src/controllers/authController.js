import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import {
  clearAuthCookies,
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  setAuthCookies,
} from '../utils/tokens.js';
import { env } from '../config/env.js';

export const getCsrf = asyncHandler(async (req, res) => {
  const csrfToken = req.cookies?.[CSRF_COOKIE_NAME] || generateCsrfToken();
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: env.isProd,
    sameSite: env.isProd && env.cookieSameSite === 'none' ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({ success: true, csrfToken });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, language } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'reader',
    preferences: {
      language: language || 'en',
    },
  });

  const csrfToken = setAuthCookies(res, user);
  res.status(201).json({
    success: true,
    user: user.toSafeJSON(),
    csrfToken,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const csrfToken = setAuthCookies(res, user);
  res.json({
    success: true,
    user: user.toSafeJSON(),
    csrfToken,
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.bio !== undefined) updates.bio = req.body.bio;
  if (req.body.avatar !== undefined) updates.avatar = req.body.avatar;
  if (req.body.preferences) {
    updates.preferences = {
      ...req.user.preferences?.toObject?.(),
      ...req.body.preferences,
    };
  }

  const updated = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true });
  res.json({
    success: true,
    user: updated.toSafeJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ success: true, message: 'Password updated successfully' });
});
