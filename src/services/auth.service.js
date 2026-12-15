import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';
import { User } from '../models/User.js';
import { blacklistToken } from './tokenBlacklist.service.js';

const sanitizeUser = (user) => (typeof user.toSafeObject === 'function' ? user.toSafeObject() : user);

export const registerUser = async ({ name, email, password }) => {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('Email is already in use', 409, undefined, 'EMAIL_IN_USE');
  }

  const user = await User.create({ name, email, password });
  const token = signToken({ sub: String(user._id) });
  return { user: sanitizeUser(user), token };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401, undefined, 'INVALID_CREDENTIALS');
  }

  const ok = await user.comparePassword(password);
  if (!ok) {
    throw new AppError('Invalid email or password', 401, undefined, 'INVALID_CREDENTIALS');
  }

  const token = signToken({ sub: String(user._id) });
  // Don't return password
  const safe = await User.findById(user._id);
  return { user: sanitizeUser(safe), token };
};

export const logoutUser = async ({ token, tokenPayload }) => {
  // Stateless JWT logout via blacklist (per-process). Clients should also discard the token.
  blacklistToken(token, tokenPayload?.exp);
  return { loggedOut: true };
};

export const getUserById = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404, undefined, 'USER_NOT_FOUND');
  return sanitizeUser(user);
};

export const updateProfile = async (userId, updates) => {
  const allowed = ['name', 'avatarUrl', 'bio'];
  const payload = {};
  for (const key of allowed) {
    if (updates[key] !== undefined) payload[key] = updates[key];
  }

  const user = await User.findByIdAndUpdate(userId, payload, {
    new: true,
    runValidators: true,
  });

  if (!user) throw new AppError('User not found', 404, undefined, 'USER_NOT_FOUND');
  return sanitizeUser(user);
};

export const searchUsers = async ({ q, currentUserId, limit = 20 }) => {
  const filter = { _id: { $ne: currentUserId } };
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter)
    .sort({ name: 1 })
    .limit(Math.min(Math.max(limit, 1), 50));

  return users.map(sanitizeUser);
};

export const setPresence = async (userId, { isOnline, lastSeen = new Date() }) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { isOnline: Boolean(isOnline), lastSeen: lastSeen ? new Date(lastSeen) : new Date() },
    { new: true }
  );
  if (!user) throw new AppError('User not found', 404, undefined, 'USER_NOT_FOUND');
  return sanitizeUser(user);
};
