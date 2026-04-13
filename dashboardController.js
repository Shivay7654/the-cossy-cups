// ============================================
// Dashboard Controller — Admin dashboard data
// ============================================
// Now uses Firestore via services instead of Mongoose.

const OrderService = require('../services/orderService');
const ProductService = require('../services/productService');

/**
 * GET /api/admin/dashboard
 * Get all dashboard statistics
 */
exports.getDashboardData = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);

    // Today's orders
    const todayOrders = await OrderService.find({
      placedAt: { $gte: startOfToday, $lt: endOfToday }
    });

    // Today's revenue
    const todayRevenue = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    // Today's items sold
    const todayItemsSold = todayOrders.reduce((sum, o) => {
      return sum + o.items.reduce((s, item) => s + item.quantity, 0);
    }, 0);

    // Active tables (tables with non-delivered orders)
    const activeTables = await OrderService.distinct('tableNumber', {
      isDelivered: false
    });

    // Low stock products
    const lowStockProducts = await ProductService.find({
      $expr: { $lte: ['$currentStock', '$minStockThreshold'] },
      isActive: true
    }, {
      select: 'name currentStock minStockThreshold category'
    });

    // Expiring products (within 7 days)
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const expiringProducts = await ProductService.find({
      expiryDate: { $ne: null, $lte: sevenDaysFromNow },
      isActive: true
    }, {
      select: 'name expiryDate category',
      sort: { expiryDate: 1 }
    });

    // Recent 10 orders
    const recentOrders = await OrderService.find(
      {},
      { sort: { placedAt: -1 }, limit: 10 }
    );

    // Weekly revenue (last 7 days)
    const weeklyRevenue = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

      const dayOrders = await OrderService.find({
        placedAt: { $gte: dayStart, $lt: dayEnd }
      });

      const revenue = dayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      const orderCount = dayOrders.length;

      weeklyRevenue.push({
        date: dayStart.toISOString().split('T')[0],
        day: dayStart.toLocaleDateString('en-US', { weekday: 'short' }),
        revenue,
        orders: orderCount
      });
    }

    res.json({
      success: true,
      data: {
        todayRevenue,
        todayOrders: todayOrders.length,
        todayItemsSold,
        activeTables: activeTables.length,
        activeTableNumbers: activeTables,
        lowStockProducts,
        expiringProducts,
        recentOrders,
        weeklyRevenue
      }
    });
  } catch (error) {
    next(error);
  }
};
