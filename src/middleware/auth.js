import { AppError } from '../utils/AppError.js';
import { verifyToken } from '../utils/jwt.js';
import { User } from '../models/User.js';
import { isTokenBlacklisted } from '../services/tokenBlacklist.service.js';

const getBearerToken = (req) => {
  const header = req.headers.authorization;
  if (header && typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  // Optional: support token via query for limited cases (not used by default)
  return null;
};

export const authenticate = async (req, _res, next) => {
  try {
    const token = getBearerToken(req);
    if (!token) {
      return next(new AppError('Authentication required', 401, undefined, 'AUTH_REQUIRED'));
    }

    if (isTokenBlacklisted(token)) {
      return next(new AppError('Token has been logged out', 401, undefined, 'TOKEN_REVOKED'));
    }

    const decoded = verifyToken(token);
    const userId = decoded?.sub;
    if (!userId) {
      return next(new AppError('Invalid token payload', 401, undefined, 'INVALID_TOKEN'));
    }

    const user = await User.findById(userId);
    if (!user) {
      return next(new AppError('User no longer exists', 401, undefined, 'USER_NOT_FOUND'));
    }

    req.user = user;
    req.auth = { token, tokenPayload: decoded };
    return next();
  } catch (err) {
    return next(err);
  }
};

export const optionalAuthenticate = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header) return next();
  return authenticate(req, _res, next);
};
