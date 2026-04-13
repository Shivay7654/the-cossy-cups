// ============================================
// Admin Routes — Protected routes for admin operations
// ============================================
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

// Controllers
const dashboardController = require('../controllers/dashboardController');
const productController = require('../controllers/productController');
const orderController = require('../controllers/orderController');
const inventoryController = require('../controllers/inventoryController');
const qrController = require('../controllers/qrController');

// Middleware
const authMiddleware = require('../middleware/authMiddleware');
const roleCheck = require('../middleware/roleCheck');
const {
  productRules,
  productUpdateRules,
  stockUpdateRules,
  orderStatusRules,
  paginationRules,
  handleValidation
} = require('../middleware/validator');

// All admin routes require authentication + admin role
router.use(authMiddleware);
router.use(roleCheck('admin'));

// ── Multer configuration for memory uploads ──
// Use memory storage for Firebase Cloud Storage compatibility
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (JPEG, PNG, WebP, GIF) are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 }
});

// ── Dashboard ──
router.get('/dashboard', dashboardController.getDashboardData);

// ── Products ──
router.get('/products', paginationRules, handleValidation, productController.getAllProducts);
router.get('/products/categories/list', productController.getCategories);
router.get('/products/:id', productController.getProduct);
router.post('/products', upload.single('image'), productRules, handleValidation, productController.createProduct);
router.put('/products/:id', upload.single('image'), productUpdateRules, handleValidation, productController.updateProduct);
router.delete('/products/:id', productController.deleteProduct);

// ── Inventory ──
router.put('/inventory/:id/stock', stockUpdateRules, handleValidation, inventoryController.updateStock);
router.get('/inventory/low-stock', inventoryController.getLowStockProducts);
router.get('/inventory/expiring', inventoryController.getExpiringProducts);
router.get('/inventory/stats', inventoryController.getInventoryStats);

// ── Orders ──
router.get('/orders', paginationRules, handleValidation, orderController.getAllOrders);
router.get('/orders/live', orderController.getLiveOrders);
router.get('/orders/:id', orderController.getOrder);
router.put('/orders/:id/status', orderStatusRules, handleValidation, orderController.updateOrderStatus);
router.put('/orders/:id/deliver', orderController.markDelivered);

// ── QR Codes ──
router.post('/qr/generate', qrController.generateQRCodes);
router.get('/qr/tables', qrController.getTables);
router.get('/qr/:tableNumber/download', qrController.downloadQR);

module.exports = router;
