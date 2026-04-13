// ============================================
// Inventory Controller — Stock management & analytics
// ============================================
// Now uses Firestore via ProductService instead of Mongoose.

const ProductService = require('../services/productService');
const { sendLowStockAlert } = require('../utils/mailer');
const logger = require('../utils/logger');

/**
 * PUT /api/admin/inventory/:id/stock
 * Update stock for a product (restock operation)
 */
exports.updateStock = async (req, res, next) => {
  try {
    const { addStock, oldStockRemaining, expiryDate, minStockThreshold } = req.body;

    const product = await ProductService.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Update stock values
    if (addStock !== undefined) {
      const addQty = parseInt(addStock);
      product.oldStockRemaining = product.currentStock;
      product.newStockAdded = addQty;
      product.currentStock += addQty;
      product.lastRestockDate = new Date().toISOString();
    }

    if (oldStockRemaining !== undefined) {
      product.oldStockRemaining = parseInt(oldStockRemaining);
    }

    if (expiryDate !== undefined) {
      product.expiryDate = expiryDate ? new Date(expiryDate).toISOString() : null;
    }

    if (minStockThreshold !== undefined) {
      product.minStockThreshold = parseInt(minStockThreshold);
    }

    const updatedProduct = await ProductService.save(product);

    logger.info(`Stock updated for: ${updatedProduct.name}`, {
      added: addStock,
      currentStock: updatedProduct.currentStock
    });

    res.json({
      success: true,
      message: 'Stock updated successfully',
      data: updatedProduct
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/inventory/low-stock
 * Get all products with stock below threshold
 */
exports.getLowStockProducts = async (req, res, next) => {
  try {
    const products = await ProductService.find({
      $expr: { $lte: ['$currentStock', '$minStockThreshold'] },
      isActive: true
    }, { sort: { currentStock: 1 } });

    res.json({
      success: true,
      data: products,
      count: products.length
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/inventory/expiring
 * Get products expiring within specified days (default 7)
 */
exports.getExpiringProducts = async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);

    const products = await ProductService.find({
      expiryDate: { $ne: null, $lte: futureDate },
      isActive: true
    }, { sort: { expiryDate: 1 } });

    res.json({
      success: true,
      data: products,
      count: products.length
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/inventory/stats
 * Get inventory statistics for charts
 */
exports.getInventoryStats = async (req, res, next) => {
  try {
    // Top 10 sold items
    const topSold = await ProductService.find(
      { isActive: true },
      {
        sort: { unitsSold: -1 },
        limit: 10,
        select: 'name unitsSold category'
      }
    );

    // Category distribution
    const categoryStats = await ProductService.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalStock: { $sum: '$currentStock' },
          totalSold: { $sum: '$unitsSold' }
        }
      }
    ]);

    // Overall stats
    const totalProducts = await ProductService.countDocuments({ isActive: true });
    const lowStockCount = await ProductService.countDocuments({
      $expr: { $lte: ['$currentStock', '$minStockThreshold'] },
      isActive: true
    });

    const now = new Date();
    const sevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const expiringCount = await ProductService.countDocuments({
      expiryDate: { $ne: null, $lte: sevenDays },
      isActive: true
    });

    res.json({
      success: true,
      data: {
        topSold,
        categoryStats,
        totalProducts,
        lowStockCount,
        expiringCount
      }
    });
  } catch (error) {
    next(error);
  }
};
