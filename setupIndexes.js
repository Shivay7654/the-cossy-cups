// ============================================
// Setup Indexes Script — Firestore composite indexes info
// ============================================
// Run: node utils/setupIndexes.js
//
// NOTE: Firestore creates single-field indexes automatically.
// Composite indexes must be created via the Firebase Console or
// the firestore.indexes.json file. This script provides guidance.

require('dotenv').config();
require('../config/firebase');

async function setupIndexes() {
  try {
    console.log('🔥 Firebase Firestore - Index Guide');
    console.log('====================================\n');

    console.log('ℹ️  Firestore automatically creates single-field indexes for all fields.');
    console.log('    Composite indexes need to be set up in the Firebase Console.\n');

    console.log('📋 Recommended Composite Indexes:\n');

    console.log('   Products Collection:');
    console.log('   ─────────────────────');
    console.log('   1. category ASC, isActive ASC');
    console.log('   2. isActive ASC, currentStock ASC');
    console.log('   3. isActive ASC, unitsSold DESC');
    console.log('   4. isActive ASC, expiryDate ASC');
    console.log('');

    console.log('   Orders Collection:');
    console.log('   ──────────────────');
    console.log('   1. status ASC, placedAt DESC');
    console.log('   2. tableNumber ASC, status ASC');
    console.log('   3. isDelivered ASC, placedAt DESC');
    console.log('   4. isDelivered ASC, updatedAt DESC');
    console.log('');

    console.log('   Tables Collection:');
    console.log('   ──────────────────');
    console.log('   1. isActive ASC, tableNumber ASC');
    console.log('');

    console.log('🔗 Create these at: https://console.firebase.google.com/project/the-cossy-cup/firestore/indexes');
    console.log('\n💡 TIP: Firestore will prompt you to create needed indexes when queries fail.');
    console.log('   Each error message includes a direct link to create the required index.\n');

    console.log('✅ Index guidance complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

setupIndexes();
