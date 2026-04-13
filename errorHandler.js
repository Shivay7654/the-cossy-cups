// ============================================
// Global Error Handler — Never expose stack traces to client
// ============================================
// Updated from Mongoose-specific errors to Firestore-compatible errors.

const errorHandler = (err, req, res, next) => {
  // Log full error for debugging (server-side only)
  console.error('Error:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    timestamp: new Date().toISOString()
  });

  // Firestore / custom validation errors
  if (err.name === 'ValidationError' || err.code === 'invalid-argument') {
    const messages = err.errors
      ? Object.values(err.errors).map(e => e.message)
      : [err.message];
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: messages
    });
  }

  // Duplicate key error (custom from services)
  if (err.code === 11000) {
    const field = err.keyValue ? Object.keys(err.keyValue)[0] : 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${field}. This ${field} already exists.`
    });
  }

  // Firestore "not found" errors
  if (err.code === 5 || err.code === 'not-found') {
    return res.status(404).json({
      success: false,
      message: 'Resource not found'
    });
  }

  // Firestore permission denied
  if (err.code === 7 || err.code === 'permission-denied') {
    return res.status(403).json({
      success: false,
      message: 'Permission denied. Check Firestore security rules.'
    });
  }

  // Firestore unavailable
  if (err.code === 14 || err.code === 'unavailable') {
    return res.status(503).json({
      success: false,
      message: 'Database temporarily unavailable. Please try again.'
    });
  }

  // Invalid document ID (equivalent to Mongoose CastError)
  if (err.message && err.message.includes('invalid') && err.message.includes('id')) {
    return res.status(400).json({
      success: false,
      message: 'Invalid document ID format'
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired'
    });
  }

  // Multer file upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'File too large. Maximum size is 5MB.'
    });
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      message: 'Unexpected file field'
    });
  }

  // Default server error — never expose internals
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error'
  });
};

module.exports = errorHandler;
