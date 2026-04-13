// ============================================
// Auth Middleware — JWT verification for protected routes
// ============================================
// Now uses Firestore via UserService instead of Mongoose.

const jwt = require('jsonwebtoken');
const UserService = require('../services/userService');

/**
 * Verifies JWT from httpOnly cookie.
 * Attaches user object to req.user if valid.
 */
const authMiddleware = async (req, res, next) => {
  try {
    // Get token from httpOnly cookie
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No authentication token provided.'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user in Firestore (password excluded by default)
    const user = await UserService.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. User not found.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please log in again.'
      });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.'
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Authentication error.'
    });
  }
};

module.exports = authMiddleware;
