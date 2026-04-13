// ============================================
// Table Model — Cafe tables for QR code mapping
// ============================================
const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  tableNumber: {
    type: Number,
    required: true,
    unique: true,
    min: 1
  },
  qrCodeUrl: {
    type: String,
    default: ''
  },
  qrCodeImage: {
    type: String,
    default: '' // Base64 or file path
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  strict: true
});

module.exports = mongoose.model('Table', tableSchema);
