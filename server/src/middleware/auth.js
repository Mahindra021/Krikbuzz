import { User } from '../models/User.js';
import { verifyToken } from '../services/authService.js';
import { AppError, asyncHandler } from './errorHandler.js';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token.trim();
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    const message = err?.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid authentication token';
    throw new AppError(401, message, 'UNAUTHORIZED');
  }

  const user = await User.findById(payload.sub).lean();
  if (!user) {
    throw new AppError(401, 'User account no longer exists', 'UNAUTHORIZED');
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt || null,
  };
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) return next();
  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.sub).lean();
    if (user) {
      req.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      };
    }
  } catch {
    // Public endpoints proceed as anonymous if token is invalid or expired.
  }
  return next();
});

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'Insufficient permissions for this action', 'FORBIDDEN'));
    }
    return next();
  };
}
