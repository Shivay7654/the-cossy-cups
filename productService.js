// ============================================
// Product Service — Firestore-based product operations
// ============================================
// Replaces Mongoose Product model with Firestore collection operations.

const { db, admin } = require('../config/firebase');

const COLLECTION = 'products';
const productsRef = db.collection(COLLECTION);

/**
 * Compute virtual fields for a product
 */
function addVirtuals(product) {
  // isLowStock virtual
  product.isLowStock = product.currentStock <= product.minStockThreshold;

  // expiryStatus virtual
  if (!product.expiryDate) {
    product.expiryStatus = 'none';
  } else {
    const expiry = product.expiryDate instanceof Date
      ? product.expiryDate
      : new Date(product.expiryDate);
    const now = new Date();
    const diff = expiry - now;
    const days = diff / (1000 * 60 * 60 * 24);
    if (days < 0) product.expiryStatus = 'expired';
    else if (days < 7) product.expiryStatus = 'critical';
    else if (days < 30) product.expiryStatus = 'warning';
    else product.expiryStatus = 'safe';
  }

  return product;
}

/**
 * Convert Firestore doc to plain object with virtuals
 */
function docToProduct(doc) {
  const data = { id: doc.id, _id: doc.id, ...doc.data() };
  // Convert Firestore Timestamps to ISO strings
  if (data.createdAt && data.createdAt.toDate) data.createdAt = data.createdAt.toDate().toISOString();
  if (data.updatedAt && data.updatedAt.toDate) data.updatedAt = data.updatedAt.toDate().toISOString();
  if (data.expiryDate && data.expiryDate.toDate) data.expiryDate = data.expiryDate.toDate().toISOString();
  if (data.lastRestockDate && data.lastRestockDate.toDate) data.lastRestockDate = data.lastRestockDate.toDate().toISOString();
  return addVirtuals(data);
}

/**
 * Find all products with filtering, sorting, and pagination
 */
async function find(filter = {}, options = {}) {
  let query = productsRef;

  // Apply simple equality filters
  const simpleFilters = ['category', 'isActive'];
  simpleFilters.forEach(key => {
    if (filter[key] !== undefined) {
      query = query.where(key, '==', filter[key]);
    }
  });

  // Stock > 0 filter (for customer menu)
  if (filter.currentStock && filter.currentStock.$gt !== undefined) {
    query = query.where('currentStock', '>', filter.currentStock.$gt);
  }

  // Low stock filter: currentStock <= minStockThreshold
  // Firestore can't do cross-field comparisons, so we fetch and filter client-side
  const isLowStockQuery = filter.$expr &&
    filter.$expr.$lte &&
    filter.$expr.$lte[0] === '$currentStock' &&
    filter.$expr.$lte[1] === '$minStockThreshold';

  // Expiry date filter
  if (filter.expiryDate) {
    if (filter.expiryDate.$ne === null) {
      // Filter out null expiry dates — handled client-side
    }
    if (filter.expiryDate.$lte) {
      // Will filter client-side for complex date comparisons
    }
  }

  // Search by name (Firestore doesn't support regex, use prefix matching)
  // For full-text search, we'll fetch and filter client-side
  const searchFilter = filter.name && filter.name.$regex;

  // Apply sorting
  if (options.sort) {
    const sortEntries = Object.entries(options.sort);
    sortEntries.forEach(([field, direction]) => {
      // Avoid ordering by fields we're doing inequality filters on
      // unless they're the same field (Firestore limitation)
      query = query.orderBy(field, direction === 1 || direction === 'asc' ? 'asc' : 'desc');
    });
  }

  // Execute query
  let snapshot;
  try {
    snapshot = await query.get();
  } catch (e) {
    // If the composite index doesn't exist, fall back to simpler query
    // and sort client-side
    query = productsRef;
    simpleFilters.forEach(key => {
      if (filter[key] !== undefined) {
        query = query.where(key, '==', filter[key]);
      }
    });
    snapshot = await query.get();
  }

  let results = snapshot.docs.map(docToProduct);

  // Client-side filtering for complex queries
  if (isLowStockQuery) {
    results = results.filter(p => p.currentStock <= p.minStockThreshold);
  }

  if (filter.currentStock && filter.currentStock.$gt !== undefined && !snapshot.docs.length) {
    // Already handled by Firestore query
  }

  if (searchFilter) {
    const regex = new RegExp(searchFilter, filter.name.$options || 'i');
    results = results.filter(p => regex.test(p.name));
  }

  if (filter.expiryDate) {
    if (filter.expiryDate.$ne === null) {
      results = results.filter(p => p.expiryDate !== null && p.expiryDate !== undefined);
    }
    if (filter.expiryDate.$lte) {
      const maxDate = new Date(filter.expiryDate.$lte);
      results = results.filter(p => {
        if (!p.expiryDate) return false;
        return new Date(p.expiryDate) <= maxDate;
      });
    }
  }

  // Client-side sorting if needed
  if (options.sort) {
    const sortEntries = Object.entries(options.sort);
    results.sort((a, b) => {
      for (const [field, direction] of sortEntries) {
        const dir = (direction === 1 || direction === 'asc') ? 1 : -1;
        if (a[field] < b[field]) return -1 * dir;
        if (a[field] > b[field]) return 1 * dir;
      }
      return 0;
    });
  }

  // Select specific fields
  if (options.select) {
    const fields = options.select.split(' ');
    results = results.map(p => {
      const selected = { id: p.id, _id: p._id };
      fields.forEach(f => {
        if (f && p[f] !== undefined) selected[f] = p[f];
      });
      // Always include virtuals
      addVirtuals(selected);
      return selected;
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
 * Find a product by ID
 */
async function findById(id) {
  const doc = await productsRef.doc(id).get();
  if (!doc.exists) return null;
  return docToProduct(doc);
}

/**
 * Create a new product
 */
async function create(productData) {
  const now = admin.firestore.FieldValue.serverTimestamp();
  const data = {
    name: productData.name,
    description: productData.description || '',
    category: productData.category,
    price: productData.price,
    image: productData.image || '/shared/images/default-product.jpg',
    currentStock: productData.currentStock || 0,
    unitsSold: productData.unitsSold || 0,
    newStockAdded: productData.newStockAdded || 0,
    lastRestockDate: productData.lastRestockDate || null,
    oldStockRemaining: productData.oldStockRemaining || 0,
    expiryDate: productData.expiryDate ? new Date(productData.expiryDate) : null,
    minStockThreshold: productData.minStockThreshold ?? 10,
    isActive: productData.isActive !== undefined ? productData.isActive : true,
    createdAt: now,
    updatedAt: now
  };

  const docRef = await productsRef.add(data);
  const created = await docRef.get();
  return docToProduct(created);
}

/**
 * Insert many products (for seeding)
 */
async function insertMany(productsArray) {
  const results = [];
  // Use batched writes (max 500 per batch)
  const batchSize = 450;
  for (let i = 0; i < productsArray.length; i += batchSize) {
    const batch = db.batch();
    const chunk = productsArray.slice(i, i + batchSize);

    chunk.forEach(productData => {
      const docRef = productsRef.doc();
      const now = new Date().toISOString();
      const data = {
        name: productData.name,
        description: productData.description || '',
        category: productData.category,
        price: productData.price,
        image: productData.image || '/shared/images/default-product.jpg',
        currentStock: productData.currentStock || 0,
        unitsSold: productData.unitsSold || 0,
        newStockAdded: productData.newStockAdded || 0,
        lastRestockDate: productData.lastRestockDate || null,
        oldStockRemaining: productData.oldStockRemaining || 0,
        expiryDate: productData.expiryDate ? new Date(productData.expiryDate).toISOString() : null,
        minStockThreshold: productData.minStockThreshold ?? 10,
        isActive: productData.isActive !== undefined ? productData.isActive : true,
        createdAt: now,
        updatedAt: now
      };
      batch.set(docRef, data);
      results.push({ id: docRef.id, _id: docRef.id, ...data });
    });

    await batch.commit();
  }

  return results.map(addVirtuals);
}

/**
 * Update a product by ID
 */
async function findByIdAndUpdate(id, updates, options = {}) {
  const docRef = productsRef.doc(id);
  const doc = await docRef.get();
  if (!doc.exists) return null;

  const updateData = { ...updates, updatedAt: admin.firestore.FieldValue.serverTimestamp() };

  // Convert date strings to Date objects
  if (updateData.expiryDate && typeof updateData.expiryDate === 'string') {
    updateData.expiryDate = new Date(updateData.expiryDate);
  }

  await docRef.update(updateData);

  if (options.new !== false) {
    const updated = await docRef.get();
    return docToProduct(updated);
  }
  return docToProduct(doc);
}

/**
 * Save product (update in-place, mimicking Mongoose .save())
 */
async function save(product) {
  const id = product.id || product._id;
  const docRef = productsRef.doc(id);

  const data = { ...product };
  delete data.id;
  delete data._id;
  delete data.isLowStock;
  delete data.expiryStatus;
  data.updatedAt = admin.firestore.FieldValue.serverTimestamp();

  await docRef.update(data);
  const updated = await docRef.get();
  return docToProduct(updated);
}

/**
 * Get distinct values for a field
 */
async function distinct(field, filter = {}) {
  const results = await find(filter);
  const values = [...new Set(results.map(r => r[field]).filter(v => v !== undefined))];
  return values;
}

/**
 * Delete all products
 */
async function deleteMany(filter = {}) {
  const results = await find(filter);
  const batch = db.batch();
  results.forEach(r => batch.delete(productsRef.doc(r.id)));
  await batch.commit();
  return { deletedCount: results.length };
}

/**
 * Aggregate (simulated) — Category stats
 */
async function aggregate(pipeline) {
  // Simplified aggregation for the specific use cases in this app
  const matchStage = pipeline.find(s => s.$match);
  const groupStage = pipeline.find(s => s.$group);

  let products = await find(matchStage ? matchStage.$match : {});

  if (groupStage) {
    const groupField = groupStage.$group._id.replace('$', '');
    const groups = {};

    products.forEach(p => {
      const key = p[groupField];
      if (!groups[key]) {
        groups[key] = { _id: key };
        // Initialize aggregation fields
        Object.entries(groupStage.$group).forEach(([field, op]) => {
          if (field === '_id') return;
          if (op.$sum === 1) groups[key][field] = 0;
          else if (op.$sum) groups[key][field] = 0;
        });
      }

      Object.entries(groupStage.$group).forEach(([field, op]) => {
        if (field === '_id') return;
        if (op.$sum === 1) groups[key][field]++;
        else if (op.$sum) {
          const sumField = op.$sum.replace('$', '');
          groups[key][field] += p[sumField] || 0;
        }
      });
    });

    return Object.values(groups);
  }

  return products;
}

module.exports = {
  find,
  findById,
  create,
  insertMany,
  findByIdAndUpdate,
  save,
  countDocuments,
  distinct,
  deleteMany,
  aggregate,
  addVirtuals,
  COLLECTION
};
