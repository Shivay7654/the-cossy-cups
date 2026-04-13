// ============================================
// Auth Routes — Login, Logout, Current User
// ============================================
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { loginLimiter } = require('../middleware/rateLimiter');
const { loginRules, handleValidation } = require('../middleware/validator');

// POST /api/auth/login — Admin login
router.post('/login', loginLimiter, loginRules, handleValidation, authController.login);

// POST /api/auth/logout — Logout
router.post('/logout', authController.logout);

// GET /api/auth/me — Get current user (protected)
router.get('/me', authMiddleware, authController.getMe);

module.exports = router;
