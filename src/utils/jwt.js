import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signToken = (payload, options = {}) =>
  jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    ...options,
  });

export const verifyToken = (token) => jwt.verify(token, env.JWT_SECRET);

// True when the token was issued (iat, in seconds) before the user's password
// was last changed. Used to invalidate pre-reset sessions after a password reset.
export const tokenIssuedBeforePasswordChange = (decoded, user) =>
  Boolean(
    user?.passwordChangedAt &&
      decoded?.iat &&
      decoded.iat < Math.floor(new Date(user.passwordChangedAt).getTime() / 1000)
  );
