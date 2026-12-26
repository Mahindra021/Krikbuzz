export class AppError extends Error {
  constructor(statusCode, message, code = 'ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundApiHandler(req, res) {
  res.status(404).json({
    error: 'API endpoint not found',
    code: 'NOT_FOUND',
    path: req.originalUrl,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err?.name === 'ZodError') {
    return res.status(400).json({
      error: err.issues?.[0]?.message || 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: err.issues?.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      error: `Duplicate value for ${field}`,
      code: 'DUPLICATE_KEY',
    });
  }

  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid authentication token',
      code: 'UNAUTHORIZED',
    });
  }

  const statusCode = err?.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[server-error]', err?.message || err);
  }

  return res.status(statusCode).json({
    error: statusCode >= 500 && isProd ? 'Internal server error' : err?.message || 'Internal server error',
    code: err?.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
    ...(err?.details ? { details: err.details } : {}),
  });
}
