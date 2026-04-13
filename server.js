// ============================================
// The Cosy Cup — Express Server
// ============================================
// Production-ready Express server with security middleware,
// Firebase Firestore database, and static file serving.

require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');

const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');

// Initialize Firebase (this sets up Firestore connection)
const { db } = require('./config/firebase');

// Route imports
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const customerRoutes = require('./routes/customer');

const app = express();

// ── Security Middleware ──────────────────────────────────────

// Helmet — secure HTTP headers
// Note: Relaxed CSP for development; tighten for production
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com"],
      scriptSrcAttr: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false
}));

// CORS configuration
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || 'http://localhost:5000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ── Body Parsing & Sanitization ──────────────────────────────

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// XSS protection — sanitize input
// Note: Using manual sanitization via express-validator

// ── Performance Middleware ────────────────────────────────────

// Gzip compression for all responses
app.use(compression());

// Request logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ── Static Files ─────────────────────────────────────────────

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve uploaded files
app.use('/uploads', express.static(uploadsDir, {
  maxAge: '1d',
  etag: true
}));

// Serve frontend static files with caching
app.use('/admin', express.static(path.join(__dirname, '..', 'frontend', 'admin'), {
  maxAge: '1d'
}));
app.use('/customer', express.static(path.join(__dirname, '..', 'frontend', 'customer'), {
  maxAge: '1d'
}));
app.use('/shared', express.static(path.join(__dirname, '..', 'frontend', 'shared'), {
  maxAge: '1d'
}));
app.use('/public', express.static(path.join(__dirname, '..', 'public'), {
  maxAge: '1d'
}));

// ── API Routes ───────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', customerRoutes);

// ── Page Routes (serve HTML files) ───────────────────────────

// Customer ordering page
app.get('/order', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'customer', 'menu.html'));
});

// Order status page
app.get('/order-status', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'customer', 'order-status.html'));
});

// Admin pages
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'admin', 'login.html'));
});
app.get('/admin/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'admin', 'dashboard.html'));
});
app.get('/admin/inventory', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'admin', 'inventory.html'));
});
app.get('/admin/orders', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'admin', 'orders.html'));
});
app.get('/admin/products', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'admin', 'products.html'));
});
app.get('/admin/qr-codes', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'admin', 'qr-codes.html'));
});

// Root redirect
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'customer', 'menu.html'));
});

// ── 404 Handler ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// ── Global Error Handler ─────────────────────────────────────
app.use(errorHandler);

// ── Server Start ─────────────────────────────────────────────

const PORT = process.env.PORT || 5000;

// For HTTPS in production with Let's Encrypt:
// const https = require('https');
// const sslOptions = {
//   key: fs.readFileSync('/etc/letsencrypt/live/yourdomain.com/privkey.pem'),
//   cert: fs.readFileSync('/etc/letsencrypt/live/yourdomain.com/fullchain.pem')
// };
// https.createServer(sslOptions, app).listen(443);

// Verify Firestore connection by attempting a test read
(async () => {
  try {
    // Quick test: list collections to verify connectivity
    const collections = await db.listCollections();
    const collectionNames = [];
    for (const col of collections) {
      collectionNames.push(col.id);
    }
    logger.info(`✅ Firestore connected. Collections: [${collectionNames.join(', ')}]`);

    app.listen(PORT, () => {
      logger.info(`☕ The Cosy Cup server running on port ${PORT}`);
      logger.info(`📱 Customer menu: http://localhost:${PORT}/order?table=1`);
      logger.info(`🔐 Admin panel: http://localhost:${PORT}/admin`);
      logger.info(`🔥 Database: Firebase Firestore (project: the-cossy-cup)`);
    });
  } catch (err) {
    logger.error('❌ Firestore connection test failed:', { error: err.message });
    logger.info('⚠️  Starting server anyway — Firestore may recover...');
    app.listen(PORT, () => {
      logger.info(`☕ The Cosy Cup server running on port ${PORT} (Firestore may be unavailable)`);
    });
  }
})();

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

module.exports = app;
