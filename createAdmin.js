// ============================================
// Create Admin Script — One-time admin setup
// ============================================
// Run: node utils/createAdmin.js

require('dotenv').config();
const bcrypt = require('bcryptjs');
const UserService = require('../services/userService');

async function createAdmin() {
  try {
    console.log('🔥 Connected to Firebase Firestore');

    // Check if admin already exists
    const email = process.env.ADMIN_EMAIL || 'owner@thecosycup.com';
    const existing = await UserService.findByEmail(email);
    if (existing) {
      console.log('⚠️  Admin account already exists:', existing.email);
      console.log('Delete the existing admin first if you want to recreate.');
      process.exit(0);
    }

    const password = process.env.ADMIN_PASSWORD || 'Admin@123';

    // Hash password with 12 salt rounds
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    const admin = await UserService.create({
      email,
      password: hashedPassword,
      role: 'admin',
      name: 'Cafe Owner'
    });

    console.log('✅ Admin account created successfully!');
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log('   ⚠️  Change the password in production!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  }
}

createAdmin();
