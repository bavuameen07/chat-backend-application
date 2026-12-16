import crypto from 'node:crypto';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { blacklistToken } from './tokenBlacklist.service.js';
import { sendPasswordResetEmail } from './mail.service.js';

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

// --- Password reset -------------------------------------------------------
// The raw token is only ever sent to the user's email. The database stores
// only its SHA-256 hash plus an expiry (15 minutes) and request timestamp.
export const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;
const PASSWORD_RESET_COOLDOWN_MS = 60 * 1000;

const hashResetToken = (token) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

const buildResetUrl = (token) =>
  `${env.FRONTEND_URL.replace(/\/+$/, '')}/reset-password?token=${token}`;

// Always resolves the same way whether or not the email is registered, so
// the response cannot be used to enumerate accounts. Issuing a new token
// overwrites (invalidates) any previous one for that account.
export const forgotPassword = async ({ email }) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+passwordResetTokenHash +passwordResetExpires +passwordResetRequestedAt'
  );

  if (!user) {
    // Spend comparable effort to the found-user path (timing hardening).
    hashResetToken(crypto.randomBytes(32).toString('hex'));
    return {};
  }

  const now = new Date();
  if (
    user.passwordResetRequestedAt &&
    now.getTime() - new Date(user.passwordResetRequestedAt).getTime() < PASSWORD_RESET_COOLDOWN_MS
  ) {
    // A live link was just issued; keep it valid, send nothing more.
    return {};
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  await User.findOneAndUpdate(
    { _id: user._id },
    {
      $set: {
        passwordResetTokenHash: hashResetToken(rawToken),
        passwordResetExpires: new Date(now.getTime() + PASSWORD_RESET_TTL_MS),
        passwordResetRequestedAt: now,
      },
    }
  );

  try {
    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl: buildResetUrl(rawToken),
    });
  } catch (err) {
    // A link the user cannot receive must not remain valid. Never log the token,
    // reset URL, password, recipient, SMTP response, or message contents.
    await User.updateOne(
      { _id: user._id, passwordResetTokenHash: hashResetToken(rawToken) },
      { $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1, passwordResetRequestedAt: 1 } }
    );
    console.error('Password reset email delivery failed');
    throw new AppError(
      'Unable to send password reset email. Please try again later.',
      503,
      undefined,
      'EMAIL_DELIVERY_FAILED'
    );
  }
  return {};
};

// Single use: on success the stored hash/expiry are cleared, so the same
// token can never be redeemed again. Unknown and expired tokens get one
// generic error. Assigning the plain password triggers the model's bcrypt
// pre-save hook, exactly like registration.
export const resetPassword = async ({ token, password }) => {
  const user = await User.findOne({
    passwordResetTokenHash: hashResetToken(token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires +passwordResetRequestedAt');

  if (!user) {
    throw new AppError('Invalid or expired reset token', 400, undefined, 'INVALID_RESET_TOKEN');
  }

  user.password = password;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  user.passwordResetRequestedAt = undefined;
  user.passwordChangedAt = new Date();
  await user.save();
  return {};
};

// Authenticated password change (Settings). Verifies current password, then
// updates to the new one using the same bcrypt pre-save hook. A fresh token is
// returned so the current session stays signed in while older tokens become invalid.
export const changePassword = async ({ userId, currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new AppError('User not found', 404, undefined, 'USER_NOT_FOUND');
  }

  const ok = await user.comparePassword(currentPassword);
  if (!ok) {
    throw new AppError('Current password is incorrect', 401, undefined, 'INVALID_CURRENT_PASSWORD');
  }

  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from your current password', 400, undefined, 'PASSWORD_UNCHANGED');
  }

  user.password = newPassword;
  // Invalidate other existing sessions. We set passwordChangedAt and also return
  // a freshly signed token (issued after this moment) for the current session.
  user.passwordChangedAt = new Date();
  await user.save();

  const token = signToken({ sub: String(user._id) });
  const safe = await User.findById(user._id);
  return { user: sanitizeUser(safe), token };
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
