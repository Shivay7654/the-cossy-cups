// ============================================
// Product Controller — CRUD operations for products
// ============================================
// Now uses Firestore via ProductService instead of Mongoose.

const ProductService = require('../services/productService');
const logger = require('../utils/logger');
const { bucket } = require('../config/firebase');
const path = require('path');

/**
 * GET /api/admin/products
 * Get all products with pagination, filtering, and sorting
 */
exports.getAllProducts = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      isActive,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query filter
    const filter = {};
    if (category) filter.category = category;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    // Get total count
    const total = await ProductService.countDocuments(filter);

    // Get paginated results
    const products = await ProductService.find(filter, {
      sort,
      skip,
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      data: products,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/products/:id
 * Get a single product by ID
 */
exports.getProduct = async (req, res, next) => {
  try {
    const product = await ProductService.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/products
 * Create a new product
 */
exports.createProduct = async (req, res, next) => {
  try {
    const productData = {
      name: req.body.name,
      description: req.body.description || '',
      category: req.body.category,
      price: parseFloat(req.body.price),
      currentStock: parseInt(req.body.currentStock) || 0,
      minStockThreshold: parseInt(req.body.minStockThreshold) || 10,
      isActive: req.body.isActive !== undefined ? req.body.isActive : true,
      expiryDate: req.body.expiryDate || null
    };

    // Handle image upload to Firebase Storage
    if (req.file) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const ext = path.extname(req.file.originalname);
      const fileName = `products/product-${uniqueSuffix}${ext}`;
      
      const file = bucket.file(fileName);
      await file.save(req.file.buffer, {
        metadata: { contentType: req.file.mimetype }
      });
      await file.makePublic();
      
      productData.image = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
    }

    const product = await ProductService.create(productData);
    logger.info(`Product created: ${product.name}`, { id: product.id });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/products/:id
 * Update a product
 */
exports.updateProduct = async (req, res, next) => {
  try {
    const updates = {};
    const allowedFields = [
      'name', 'description', 'category', 'price',
      'currentStock', 'minStockThreshold', 'isActive', 'expiryDate'
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Handle image upload to Firebase Storage
    if (req.file) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const ext = path.extname(req.file.originalname);
      const fileName = `products/product-${uniqueSuffix}${ext}`;
      
      const file = bucket.file(fileName);
      await file.save(req.file.buffer, {
        metadata: { contentType: req.file.mimetype }
      });
      await file.makePublic();
      
      updates.image = `https://storage.googleapis.com/${bucket.name}/${fileName}`;
    }

    const product = await ProductService.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    logger.info(`Product updated: ${product.name}`, { id: product.id });

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/admin/products/:id
 * Delete a product (soft delete by setting isActive = false)
 */
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await ProductService.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    logger.info(`Product deactivated: ${product.name}`, { id: product.id });

    res.json({
      success: true,
      message: 'Product deactivated successfully',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/products/categories/list
 * Get all unique categories
 */
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await ProductService.distinct('category');
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};
