// ============================================
// Product Model — Menu items and inventory tracking
// ============================================
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [100, 'Product name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
    default: ''
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: {
      values: ['drinks', 'food', 'desserts', 'specials'],
      message: 'Category must be one of: drinks, food, desserts, specials'
    },
    index: true
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  image: {
    type: String,
    default: '/shared/images/default-product.jpg'
  },
  currentStock: {
    type: Number,
    required: true,
    default: 0,
    min: [0, 'Stock cannot be negative']
  },
  unitsSold: {
    type: Number,
    default: 0,
    min: 0
  },
  newStockAdded: {
    type: Number,
    default: 0,
    min: 0
  },
  lastRestockDate: {
    type: Date,
    default: null
  },
  oldStockRemaining: {
    type: Number,
    default: 0,
    min: 0
  },
  expiryDate: {
    type: Date,
    default: null
  },
  minStockThreshold: {
    type: Number,
    default: 10,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true,
  strict: true
});

// Compound index for efficient queries
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ currentStock: 1 });
productSchema.index({ expiryDate: 1 });

// Virtual: check if stock is low
productSchema.virtual('isLowStock').get(function () {
  return this.currentStock <= this.minStockThreshold;
});

// Virtual: expiry status
productSchema.virtual('expiryStatus').get(function () {
  if (!this.expiryDate) return 'none';
  const now = new Date();
  const diff = this.expiryDate - now;
  const days = diff / (1000 * 60 * 60 * 24);
  if (days < 0) return 'expired';
  if (days < 7) return 'critical';
  if (days < 30) return 'warning';
  return 'safe';
});

// Ensure virtuals are included in JSON output
productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
