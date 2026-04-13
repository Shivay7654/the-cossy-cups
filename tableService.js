// ============================================
// Table Service — Firestore-based table operations
// ============================================
// Replaces Mongoose Table model with Firestore collection operations.

const { db, admin } = require('../config/firebase');

const COLLECTION = 'tables';
const tablesRef = db.collection(COLLECTION);

/**
 * Convert Firestore doc to plain object
 */
function docToTable(doc) {
  const data = { id: doc.id, _id: doc.id, ...doc.data() };
  if (data.createdAt && data.createdAt.toDate) data.createdAt = data.createdAt.toDate().toISOString();
  if (data.updatedAt && data.updatedAt.toDate) data.updatedAt = data.updatedAt.toDate().toISOString();
  return data;
}

/**
 * Find all tables matching a filter
 */
async function find(filter = {}, options = {}) {
  let query = tablesRef;

  Object.entries(filter).forEach(([key, value]) => {
    if (typeof value !== 'object' || value === null) {
      query = query.where(key, '==', value);
    }
  });

  if (options.sort) {
    Object.entries(options.sort).forEach(([field, direction]) => {
      query = query.orderBy(field, direction === 1 || direction === 'asc' ? 'asc' : 'desc');
    });
  }

  const snapshot = await query.get();
  return snapshot.docs.map(docToTable);
}

/**
 * Find or create a table (upsert by tableNumber)
 */
async function findOneAndUpdate(filter, data, options = {}) {
  // Find existing
  let query = tablesRef;
  Object.entries(filter).forEach(([key, value]) => {
    query = query.where(key, '==', value);
  });

  const snapshot = await query.limit(1).get();
  const now = new Date().toISOString();

  if (snapshot.empty) {
    if (options.upsert) {
      // Create new document
      const createData = { ...data, createdAt: now, updatedAt: now };
      const docRef = await tablesRef.add(createData);
      const created = await docRef.get();
      return docToTable(created);
    }
    return null;
  }

  // Update existing
  const docRef = snapshot.docs[0].ref;
  const updateData = { ...data, updatedAt: now };
  await docRef.update(updateData);

  if (options.new !== false) {
    const updated = await docRef.get();
    return docToTable(updated);
  }
  return docToTable(snapshot.docs[0]);
}

/**
 * Delete all tables
 */
async function deleteMany(filter = {}) {
  const results = await find(filter);
  const batch = db.batch();
  results.forEach(r => batch.delete(tablesRef.doc(r.id)));
  await batch.commit();
  return { deletedCount: results.length };
}

module.exports = {
  find,
  findOneAndUpdate,
  deleteMany,
  COLLECTION
};
