// ============================================
// Customer Routes — Public routes (no auth)
// ============================================
const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const orderController = require('../controllers/orderController');
const { apiLimiter, orderLimiter } = require('../middleware/rateLimiter');
const { orderRules, handleValidation } = require('../middleware/validator');

// Rate limit all customer routes
router.use(apiLimiter);

// GET /api/menu — Get active products
router.get('/menu', customerController.getMenu);

// GET /api/menu/categories — Get categories
router.get('/menu/categories', customerController.getCategories);

// POST /api/orders — Place an order (rate limited separately)
router.post('/orders', orderLimiter, orderRules, handleValidation, orderController.placeOrder);

// GET /api/orders/:orderId/status — Check order status
router.get('/orders/:orderId/status', orderController.getOrderStatus);

module.exports = router;
