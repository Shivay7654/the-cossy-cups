// ============================================
// Firebase Configuration — Firestore initialization
// ============================================
// Uses Firebase Admin SDK for server-side Firestore access.
// No service account key file needed when using projectId-based init.

const admin = require('firebase-admin');
const logger = require('../utils/logger');

const firebaseConfig = {
  apiKey: "AIzaSyBAQR_WLelT27HGVKlaw-fQG_X75KKam14",
  authDomain: "the-cossy-cup.firebaseapp.com",
  projectId: "the-cossy-cup",
  storageBucket: "the-cossy-cup.firebasestorage.app",
  messagingSenderId: "522602975088",
  appId: "1:522602975088:web:e5c0ee8f9445de8b3489b5",
  measurementId: "G-KFSF5KGJNF"
};

const fs = require('fs');
const path = require('path');

const serviceAccountPath = path.join(__dirname, '..', 'serviceAccountKey.json');

let app;

try {
  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = require(serviceAccountPath);
    app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket
    });
  } else {
    // If the file is missing, warn the user and attempt default initialization
    logger.warn('⚠️ Missing serviceAccountKey.json in the backend directory!');
    logger.warn('⚠️ Please download it from Firebase Console > Project Settings > Service Accounts.');
    
    // Fallback initializing without explicit credentials (requires GOOGLE_APPLICATION_CREDENTIALS)
    app = admin.initializeApp({
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket
    });
  }
} catch (e) {
  logger.error('Firebase initialization failed.', { error: e.message });
}

const db = admin.firestore();

// Firestore settings for optimal performance
db.settings({
  ignoreUndefinedProperties: true
});

const bucket = admin.storage().bucket();

logger.info('🔥 Firebase Admin SDK initialized');
logger.info(`📦 Firestore connected to project: ${firebaseConfig.projectId}`);

module.exports = { admin, db, bucket, firebaseConfig };
