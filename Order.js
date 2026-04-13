// ============================================
// Order Model — Customer orders with status tracking
// ============================================
const mongoose = require('mongoose');

// Generate short order IDs like CC-2401, CC-2402, etc.
function generateOrderId() {
  const date = new Date();
  const yy = date.getFullYear().toString().slice(-2);
  const mm = (date.getMonth() + 1).toString().padStart(2, '0');
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `CC-${yy}${mm}${rand}`;
}

const orderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  price: {
    type: Number,
    required: true,
    min: 0
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    unique: true,
    default: generateOrderId
  },
  tableNumber: {
    type: Number,
    required: [true, 'Table number is required'],
    min: [1, 'Table number must be at least 1'],
    index: true
  },
  customerName: {
    type: String,
    required: [true, 'Customer name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  items: {
    type: [orderItemSchema],
    validate: {
      validator: function (v) {
        return v && v.length > 0;
      },
      message: 'Order must contain at least one item'
    }
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: {
      values: ['received', 'preparing', 'ready', 'delivered'],
      message: 'Status must be one of: received, preparing, ready, delivered'
    },
    default: 'received',
    index: true
  },
  isDelivered: {
    type: Boolean,
    default: false
  },
  placedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true,
  strict: true
});

// Compound indexes for common queries
orderSchema.index({ status: 1, placedAt: -1 });
orderSchema.index({ tableNumber: 1, status: 1 });
orderSchema.index({ placedAt: -1 });
orderSchema.index({ isDelivered: 1, placedAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
