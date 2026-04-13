// ============================================
// Order Controller — Order management for admin & customers
// ============================================
// Now uses Firestore via services instead of Mongoose.

const OrderService = require('../services/orderService');
const ProductService = require('../services/productService');
const { sendLowStockAlert } = require('../utils/mailer');
const logger = require('../utils/logger');

/**
 * POST /api/orders
 * Place a new order (Customer-facing, no auth required)
 */
exports.placeOrder = async (req, res, next) => {
  try {
    const { tableNumber, customerName, items } = req.body;

    // Validate and fetch product details
    const orderItems = [];
    let totalAmount = 0;
    const lowStockProducts = [];

    for (const item of items) {
      const product = await ProductService.findById(item.productId);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product not found: ${item.productId}`
        });
      }

      if (!product.isActive) {
        return res.status(400).json({
          success: false,
          message: `Product "${product.name}" is currently unavailable`
        });
      }

      if (product.currentStock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name}". Available: ${product.currentStock}`
        });
      }

      orderItems.push({
        productId: product.id,
        name: product.name,
        quantity: item.quantity,
        price: product.price
      });

      totalAmount += product.price * item.quantity;

      // Deduct stock and increment units sold
      product.currentStock -= item.quantity;
      product.unitsSold += item.quantity;
      await ProductService.save(product);

      // Check for low stock
      if (product.currentStock <= product.minStockThreshold) {
        lowStockProducts.push(product);
      }
    }

    // Create order
    const order = await OrderService.create({
      tableNumber,
      customerName,
      items: orderItems,
      totalAmount
    });

    logger.info(`New order placed: ${order.orderId}`, {
      table: tableNumber,
      customer: customerName,
      total: totalAmount
    });

    // Send low stock alerts asynchronously (don't block response)
    lowStockProducts.forEach(product => {
      sendLowStockAlert(product).catch(err =>
        logger.error('Low stock alert failed', { product: product.name, error: err.message })
      );
    });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      data: {
        orderId: order.orderId,
        tableNumber: order.tableNumber,
        customerName: order.customerName,
        items: order.items,
        totalAmount: order.totalAmount,
        status: order.status,
        placedAt: order.placedAt
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders/:orderId/status
 * Get order status (Customer-facing, no auth required)
 */
exports.getOrderStatus = async (req, res, next) => {
  try {
    const order = await OrderService.findOne({ orderId: req.params.orderId });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: {
        orderId: order.orderId,
        tableNumber: order.tableNumber,
        customerName: order.customerName,
        items: order.items,
        totalAmount: order.totalAmount,
        status: order.status,
        isDelivered: order.isDelivered,
        placedAt: order.placedAt,
        updatedAt: order.updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/orders
 * Get all orders with filtering and pagination (Admin only)
 */
exports.getAllOrders = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      tableNumber,
      isDelivered,
      date,
      search,
      sortBy = 'placedAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (tableNumber) filter.tableNumber = parseInt(tableNumber);
    if (isDelivered !== undefined) filter.isDelivered = isDelivered === 'true';
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      filter.placedAt = { $gte: startOfDay, $lte: endOfDay };
    }
    if (search) {
      filter.$or = [
        { orderId: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    // Get total count (without pagination)
    const total = await OrderService.countDocuments(filter);

    // Get paginated results
    const orders = await OrderService.find(filter, {
      sort,
      skip,
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      data: orders,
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
 * GET /api/admin/orders/live
 * Get all non-delivered orders grouped by status (Kanban view)
 */
exports.getLiveOrders = async (req, res, next) => {
  try {
    const orders = await OrderService.find(
      { isDelivered: false },
      { sort: { placedAt: -1 } }
    );

    const kanban = {
      received: orders.filter(o => o.status === 'received'),
      preparing: orders.filter(o => o.status === 'preparing'),
      ready: orders.filter(o => o.status === 'ready'),
      delivered: []
    };

    // Also get recently delivered (last 2 hours)
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    kanban.delivered = await OrderService.find(
      {
        isDelivered: true,
        updatedAt: { $gte: twoHoursAgo }
      },
      { sort: { updatedAt: -1 }, limit: 20 }
    );

    res.json({ success: true, data: kanban });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/orders/:id/status
 * Update order status (Admin only)
 */
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const updates = { status };

    // Auto-mark as delivered when status is 'delivered'
    if (status === 'delivered') {
      updates.isDelivered = true;
    }

    const order = await OrderService.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    logger.info(`Order ${order.orderId} status updated to: ${status}`);

    res.json({
      success: true,
      message: `Order status updated to "${status}"`,
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/orders/:id/deliver
 * Mark order as delivered (Admin only)
 */
exports.markDelivered = async (req, res, next) => {
  try {
    const order = await OrderService.findByIdAndUpdate(
      req.params.id,
      { isDelivered: true, status: 'delivered' },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    logger.info(`Order ${order.orderId} marked as delivered`);

    res.json({
      success: true,
      message: 'Order marked as delivered',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/orders/:id
 * Get single order details (Admin only)
 */
exports.getOrder = async (req, res, next) => {
  try {
    const order = await OrderService.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};
