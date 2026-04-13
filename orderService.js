// ============================================
// Order Service — Firestore-based order operations
// ============================================
// Replaces Mongoose Order model with Firestore collection operations.

const { db, admin } = require('../config/firebase');

const COLLECTION = 'orders';
const ordersRef = db.collection(COLLECTION);

/**
 * Generate short order IDs like CC-2401, CC-2402, etc.
 */
function generateOrderId() {
  const date = new Date();
  const yy = date.getFullYear().toString().slice(-2);
  const mm = (date.getMonth() + 1).toString().padStart(2, '0');
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `CC-${yy}${mm}${rand}`;
}

/**
 * Convert Firestore doc to plain object
 */
function docToOrder(doc) {
  const data = { id: doc.id, _id: doc.id, ...doc.data() };
  // Convert Firestore Timestamps to ISO strings
  if (data.createdAt && data.createdAt.toDate) data.createdAt = data.createdAt.toDate().toISOString();
  if (data.updatedAt && data.updatedAt.toDate) data.updatedAt = data.updatedAt.toDate().toISOString();
  if (data.placedAt && data.placedAt.toDate) data.placedAt = data.placedAt.toDate().toISOString();
  return data;
}

/**
 * Create a new order
 */
async function create(orderData) {
  const now = new Date().toISOString();
  const data = {
    orderId: generateOrderId(),
    tableNumber: orderData.tableNumber,
    customerName: orderData.customerName,
    items: orderData.items || [],
    totalAmount: orderData.totalAmount || 0,
    status: orderData.status || 'received',
    isDelivered: orderData.isDelivered || false,
    placedAt: now,
    createdAt: now,
    updatedAt: now
  };

  const docRef = await ordersRef.add(data);
  return { id: docRef.id, _id: docRef.id, ...data };
}

/**
 * Find one order matching criteria
 */
async function findOne(filter = {}) {
  let query = ordersRef;

  Object.entries(filter).forEach(([key, value]) => {
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      // Skip complex filters, handle client-side
    } else {
      query = query.where(key, '==', value);
    }
  });

  const snapshot = await query.limit(1).get();
  if (snapshot.empty) return null;
  return docToOrder(snapshot.docs[0]);
}

/**
 * Find all orders with filtering, sorting, and pagination
 */
async function find(filter = {}, options = {}) {
  let query = ordersRef;

  // Simple equality filters
  const simpleKeys = ['status', 'tableNumber', 'isDelivered', 'orderId'];
  simpleKeys.forEach(key => {
    if (filter[key] !== undefined && typeof filter[key] !== 'object') {
      query = query.where(key, '==', filter[key]);
    }
  });

  // Execute query
  let snapshot;
  try {
    // Apply sorting
    if (options.sort) {
      Object.entries(options.sort).forEach(([field, direction]) => {
        query = query.orderBy(field, direction === 1 || direction === 'asc' ? 'asc' : 'desc');
      });
    }
    snapshot = await query.get();
  } catch (e) {
    // Fallback without ordering if composite index missing
    query = ordersRef;
    simpleKeys.forEach(key => {
      if (filter[key] !== undefined && typeof filter[key] !== 'object') {
        query = query.where(key, '==', filter[key]);
      }
    });
    snapshot = await query.get();
  }

  let results = snapshot.docs.map(docToOrder);

  // Client-side date range filtering
  if (filter.placedAt) {
    if (filter.placedAt.$gte) {
      const gte = new Date(filter.placedAt.$gte);
      results = results.filter(o => new Date(o.placedAt) >= gte);
    }
    if (filter.placedAt.$lt) {
      const lt = new Date(filter.placedAt.$lt);
      results = results.filter(o => new Date(o.placedAt) < lt);
    }
    if (filter.placedAt.$lte) {
      const lte = new Date(filter.placedAt.$lte);
      results = results.filter(o => new Date(o.placedAt) <= lte);
    }
  }

  // updatedAt range
  if (filter.updatedAt) {
    if (filter.updatedAt.$gte) {
      const gte = new Date(filter.updatedAt.$gte);
      results = results.filter(o => new Date(o.updatedAt) >= gte);
    }
  }

  // Search ($or with regex on orderId and customerName)
  if (filter.$or) {
    results = results.filter(o => {
      return filter.$or.some(condition => {
        return Object.entries(condition).some(([field, matcher]) => {
          if (matcher.$regex) {
            const regex = new RegExp(matcher.$regex, matcher.$options || 'i');
            return regex.test(o[field]);
          }
          return o[field] === matcher;
        });
      });
    });
  }

  // Client-side sorting
  if (options.sort) {
    results.sort((a, b) => {
      for (const [field, direction] of Object.entries(options.sort)) {
        const dir = (direction === 1 || direction === 'asc') ? 1 : -1;
        const aVal = a[field] || '';
        const bVal = b[field] || '';
        if (aVal < bVal) return -1 * dir;
        if (aVal > bVal) return 1 * dir;
      }
      return 0;
    });
  }

  // Pagination
  if (options.skip) {
    results = results.slice(options.skip);
  }
  if (options.limit) {
    results = results.slice(0, options.limit);
  }

  return results;
}

/**
 * Count documents matching a filter
 */
async function countDocuments(filter = {}) {
  const results = await find(filter);
  return results.length;
}

/**
 * Find order by Firestore doc ID
 */
async function findById(id) {
  const doc = await ordersRef.doc(id).get();
  if (!doc.exists) return null;
  return docToOrder(doc);
}

/**
 * Update an order by ID
 */
async function findByIdAndUpdate(id, updates, options = {}) {
  const docRef = ordersRef.doc(id);
  const doc = await docRef.get();
  if (!doc.exists) return null;

  const updateData = { ...updates, updatedAt: new Date().toISOString() };

  await docRef.update(updateData);

  if (options.new !== false) {
    const updated = await docRef.get();
    return docToOrder(updated);
  }
  return docToOrder(doc);
}

/**
 * Get distinct values for a field, with optional filter
 */
async function distinct(field, filter = {}) {
  const results = await find(filter);
  const values = [...new Set(results.map(r => r[field]).filter(v => v !== undefined))];
  return values;
}

/**
 * Delete all orders
 */
async function deleteMany(filter = {}) {
  const results = await find(filter);
  const batchSize = 450;
  for (let i = 0; i < results.length; i += batchSize) {
    const batch = db.batch();
    results.slice(i, i + batchSize).forEach(r => batch.delete(ordersRef.doc(r.id)));
    await batch.commit();
  }
  return { deletedCount: results.length };
}

module.exports = {
  create,
  findOne,
  find,
  findById,
  findByIdAndUpdate,
  countDocuments,
  distinct,
  deleteMany,
  COLLECTION
};
