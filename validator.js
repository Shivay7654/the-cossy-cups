// ============================================
// Validation Middleware — express-validator rules
// ============================================
const { body, param, query, validationResult } = require('express-validator');

// Handle validation errors
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};

// Login validation rules
const loginRules = [
  body('email')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

// Product validation rules
const productRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Product name is required')
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters')
    .escape(),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters')
    .escape(),
  body('category')
    .notEmpty().withMessage('Category is required')
    .isIn(['drinks', 'food', 'desserts', 'specials']).withMessage('Invalid category'),
  body('price')
    .isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('currentStock')
    .optional()
    .isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('minStockThreshold')
    .optional()
    .isInt({ min: 0 }).withMessage('Threshold must be a non-negative integer'),
  body('expiryDate')
    .optional({ nullable: true })
    .isISO8601().withMessage('Invalid date format'),
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be a boolean')
];

// Product update validation (all fields optional)
const productUpdateRules = [
  body('name')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters')
    .escape(),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters')
    .escape(),
  body('category')
    .optional()
    .isIn(['drinks', 'food', 'desserts', 'specials']).withMessage('Invalid category'),
  body('price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('currentStock')
    .optional()
    .isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('minStockThreshold')
    .optional()
    .isInt({ min: 0 }).withMessage('Threshold must be a non-negative integer'),
  body('expiryDate')
    .optional({ nullable: true })
    .isISO8601().withMessage('Invalid date format'),
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be a boolean')
];

// Stock update validation
const stockUpdateRules = [
  body('addStock')
    .optional()
    .isInt({ min: 0 }).withMessage('Added stock must be a non-negative integer'),
  body('oldStockRemaining')
    .optional()
    .isInt({ min: 0 }).withMessage('Old stock must be a non-negative integer'),
  body('expiryDate')
    .optional({ nullable: true })
    .isISO8601().withMessage('Invalid date format'),
  body('minStockThreshold')
    .optional()
    .isInt({ min: 0 }).withMessage('Threshold must be a non-negative integer')
];

// Order validation rules
const orderRules = [
  body('tableNumber')
    .isInt({ min: 1 }).withMessage('Valid table number is required'),
  body('customerName')
    .trim()
    .notEmpty().withMessage('Customer name is required')
    .isLength({ max: 50 }).withMessage('Name cannot exceed 50 characters')
    .escape(),
  body('items')
    .isArray({ min: 1 }).withMessage('Order must contain at least one item'),
  body('items.*.productId')
    .notEmpty().withMessage('Product ID is required')
    .isString().withMessage('Invalid product ID'),
  body('items.*.quantity')
    .isInt({ min: 1 }).withMessage('Quantity must be at least 1')
];

// Order status update validation
const orderStatusRules = [
  body('status')
    .isIn(['received', 'preparing', 'ready', 'delivered'])
    .withMessage('Invalid status value')
];

// Pagination validation
const paginationRules = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
];

module.exports = {
  handleValidation,
  loginRules,
  productRules,
  productUpdateRules,
  stockUpdateRules,
  orderRules,
  orderStatusRules,
  paginationRules
};
