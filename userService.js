// ============================================
// User Service — Firestore-based user operations
// ============================================
// Replaces Mongoose User model with Firestore collection operations.

const { db } = require('../config/firebase');

const COLLECTION = 'users';
const usersRef = db.collection(COLLECTION);

/**
 * Find a user by email
 * @param {string} email
 * @param {boolean} includePassword - Whether to include password field
 * @returns {Object|null} User document or null
 */
async function findByEmail(email, includePassword = false) {
  const snapshot = await usersRef.where('email', '==', email.toLowerCase().trim()).limit(1).get();
  if (snapshot.empty) return null;

  const doc = snapshot.docs[0];
  const data = { id: doc.id, _id: doc.id, ...doc.data() };

  if (!includePassword) {
    delete data.password;
  }

  return data;
}

/**
 * Find a user by ID
 * @param {string} id
 * @param {boolean} includePassword
 * @returns {Object|null}
 */
async function findById(id, includePassword = false) {
  const doc = await usersRef.doc(id).get();
  if (!doc.exists) return null;

  const data = { id: doc.id, _id: doc.id, ...doc.data() };

  if (!includePassword) {
    delete data.password;
  }

  return data;
}

/**
 * Create a new user
 * @param {Object} userData - { email, password, role, name }
 * @returns {Object} Created user document
 */
async function create(userData) {
  // Check for duplicate email
  const existing = await findByEmail(userData.email);
  if (existing) {
    const error = new Error(`Duplicate value for email. This email already exists.`);
    error.code = 11000;
    error.keyValue = { email: userData.email };
    throw error;
  }

  const now = new Date().toISOString();
  const data = {
    email: userData.email.toLowerCase().trim(),
    password: userData.password,
    role: userData.role || 'admin',
    name: userData.name || 'Cafe Owner',
    createdAt: now,
    updatedAt: now
  };

  const docRef = await usersRef.add(data);
  return { id: docRef.id, _id: docRef.id, ...data };
}

/**
 * Count documents matching a filter
 * @param {Object} filter
 * @returns {number}
 */
async function countDocuments(filter = {}) {
  let query = usersRef;
  Object.entries(filter).forEach(([key, value]) => {
    query = query.where(key, '==', value);
  });
  const snapshot = await query.get();
  return snapshot.size;
}

/**
 * Delete all users (for seeding/admin creation)
 * @param {Object} filter
 */
async function deleteMany(filter = {}) {
  let query = usersRef;
  Object.entries(filter).forEach(([key, value]) => {
    query = query.where(key, '==', value);
  });
  const snapshot = await query.get();
  const batch = db.batch();
  snapshot.docs.forEach(doc => batch.delete(doc.ref));
  await batch.commit();
  return { deletedCount: snapshot.size };
}

module.exports = {
  findByEmail,
  findById,
  create,
  countDocuments,
  deleteMany,
  COLLECTION
};
