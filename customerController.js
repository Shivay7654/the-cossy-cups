// ============================================
// Customer Controller — Public-facing menu & data
// ============================================
// Now uses Firestore via ProductService instead of Mongoose.

const ProductService = require('../services/productService');

/**
 * GET /api/menu
 * Get all active products for customer menu (no auth required)
 */
exports.getMenu = async (req, res, next) => {
  try {
    const { category } = req.query;

    const filter = { isActive: true, currentStock: { $gt: 0 } };
    if (category && category !== 'all') {
      filter.category = category;
    }

    const products = await ProductService.find(filter, {
      select: 'name description category price image currentStock',
      sort: { category: 1, name: 1 }
    });

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/menu/categories
 * Get available categories
 */
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await ProductService.distinct('category', {
      isActive: true,
      currentStock: { $gt: 0 }
    });
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};
