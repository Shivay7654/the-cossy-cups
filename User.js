// ============================================
// User Model — Admin authentication
// ============================================
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false // Never return password in queries by default
  },
  role: {
    type: String,
    enum: ['admin'],
    default: 'admin'
  },
  name: {
    type: String,
    default: 'Cafe Owner'
  }
}, {
  timestamps: true,
  strict: true // Prevent NoSQL injection via extra fields
});

module.exports = mongoose.model('User', userSchema);
