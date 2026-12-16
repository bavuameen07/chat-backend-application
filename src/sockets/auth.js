import { AppError } from '../utils/AppError.js';
import { verifyToken, tokenIssuedBeforePasswordChange } from '../utils/jwt.js';
import { isTokenBlacklisted } from '../services/tokenBlacklist.service.js';
import { User } from '../models/User.js';

const extractSocketToken = (socket) => {
  const authToken = socket.handshake?.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) return authToken.trim();

  const header = socket.handshake?.headers?.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }

  // Optional query fallback (useful for some clients)
  const queryToken = socket.handshake?.query?.token;
  if (typeof queryToken === 'string' && queryToken.trim()) return queryToken.trim();

  return null;
};

export const socketAuth = async (socket, next) => {
  try {
    const token = extractSocketToken(socket);
    if (!token) {
      return next(new AppError('Socket authentication required', 401, undefined, 'AUTH_REQUIRED'));
    }

    if (isTokenBlacklisted(token)) {
      return next(new AppError('Token has been logged out', 401, undefined, 'TOKEN_REVOKED'));
    }

    const decoded = verifyToken(token);
    const userId = decoded?.sub;
    if (!userId) {
      return next(new AppError('Invalid token payload', 401, undefined, 'INVALID_TOKEN'));
    }

    const user = await User.findById(userId).select('_id name email avatarUrl +passwordChangedAt');
    if (!user) {
      return next(new AppError('User not found', 401, undefined, 'USER_NOT_FOUND'));
    }

    if (tokenIssuedBeforePasswordChange(decoded, user)) {
      return next(new AppError('Password has been changed. Please sign in again.', 401, undefined, 'PASSWORD_CHANGED'));
    }

    socket.data.user = {
      _id: String(user._id),
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
    };
    socket.data.token = token;
    socket.data.tokenPayload = decoded;

    return next();
  } catch (err) {
    // Normalize to auth error for socket handshake
    const message = err?.name === 'TokenExpiredError' ? 'Token expired' : err?.message || 'Socket authentication failed';
    return next(new AppError(message, 401, undefined, 'SOCKET_AUTH_FAILED'));
  }
};
