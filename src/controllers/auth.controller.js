import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { validate } from '../middleware/validate.js';
import * as authService from '../services/auth.service.js';

export const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(50),
    email: z.string().trim().email().max(120),
    password: z.string().min(8).max(128),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().email().max(120),
    password: z.string().min(1).max(128),
  }),
};

export const updateProfileSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(50).optional(),
      avatarUrl: z.string().trim().url().max(500).optional().or(z.literal('')),
      bio: z.string().trim().max(200).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided',
    }),
};

export const searchUsersSchema = {
  query: z.object({
    q: z.string().trim().max(100).optional().default(''),
    limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  }),
};

export const forgotPasswordSchema = {
  body: z.object({
    email: z.string().trim().email().max(120),
  }),
};

export const resetPasswordSchema = {
  body: z
    .object({
      token: z.string().trim().regex(/^[a-fA-F0-9]{64}$/, 'Invalid reset token'),
      password: z.string().min(8).max(128),
      confirmPassword: z.string().min(1).max(128),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }),
};

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z.string().min(1).max(128),
      newPassword: z.string().min(8).max(128),
      confirmPassword: z.string().min(1).max(128),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }),
};

export const register = [
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const result = await authService.registerUser(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'User registered successfully',
      data: result,
    });
  }),
];

export const login = [
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const result = await authService.loginUser(req.body);
    return sendSuccess(res, {
      message: 'Login successful',
      data: result,
    });
  }),
];

export const logout = asyncHandler(async (req, res) => {
  const result = await authService.logoutUser({
    token: req.auth?.token,
    tokenPayload: req.auth?.tokenPayload,
  });
  return sendSuccess(res, { message: 'Logout successful', data: result });
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { message: 'Current user fetched', data: { user: req.user.toSafeObject() } });
});

export const updateMe = [
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const user = await authService.updateProfile(req.user._id, req.body);
    return sendSuccess(res, { message: 'Profile updated', data: { user } });
  }),
];

export const searchUsers = [
  validate(searchUsersSchema),
  asyncHandler(async (req, res) => {
    const users = await authService.searchUsers({
      q: req.query.q,
      currentUserId: req.user._id,
      limit: req.query.limit,
    });
    return sendSuccess(res, { message: 'Users fetched', data: { users } });
  }),
];

// Generic response by design: identical whether or not the email is
// registered, so this endpoint cannot be used for account enumeration.
export const forgotPassword = [
  validate(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    await authService.forgotPassword(req.body);
    return sendSuccess(res, {
      message: 'If an account exists for that email, a password reset link has been sent.',
      data: {},
    });
  }),
];

export const resetPassword = [
  validate(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const { token, password } = req.body;
    await authService.resetPassword({ token, password });
    return sendSuccess(res, {
      message: 'Password has been reset successfully. Please sign in with your new password.',
      data: {},
    });
  }),
];

export const changePassword = [
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const result = await authService.changePassword({
      userId: req.user._id,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    });
    return sendSuccess(res, {
      message: 'Password changed successfully.',
      data: result,
    });
  }),
];
