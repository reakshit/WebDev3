const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Category = require('../models/Category');
const { AppError, asyncHandler, restoreOrderStock } = require('../utils/helpers');

exports.getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalProducts,
    totalCategories,
    totalCustomers,
    totalOrders,
    revenueAgg,
    statusBreakdown,
    lowStockProducts,
    recentOrders,
  ] = await Promise.all([
    Product.countDocuments(),
    Category.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$totals.grandTotal' } } },
    ]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    Product.find({ stock: { $lte: 5 }, status: 'active' })
      .select('name stock price categoryId')
      .populate('categoryId', 'name')
      .sort({ stock: 1 })
      .limit(8)
      .lean(),
    Order.find().populate('userId', 'name email').sort({ createdAt: -1 }).limit(6).lean(),
  ]);

  res.json({
    success: true,
    stats: {
      totalRevenue: revenueAgg.length ? Number(revenueAgg[0].totalRevenue.toFixed(2)) : 0,
      totalOrders,
      totalProducts,
      totalCategories,
      totalCustomers,
      statusBreakdown: Object.fromEntries(statusBreakdown.map((r) => [r._id, r.count])),
      lowStockProducts,
      recentOrders,
    },
  });
});

exports.getAllOrders = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status && status !== 'all') filter.orderStatus = status;
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    filter.$or = [{ orderNumber: regex }, { 'addressSnapshot.fullName': regex }];
  }

  const orders = await Order.find(filter)
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, orders });
});

exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, note } = req.body;
  const order = await Order.findById(req.params.id).populate('userId', 'name email');
  if (!order) throw new AppError(404, 'Order not found.');

  if (order.orderStatus === 'Cancelled' && orderStatus !== 'Cancelled') {
    throw new AppError(400, 'Cancelled orders cannot be reopened.');
  }
  if (orderStatus === 'Cancelled' && order.orderStatus !== 'Cancelled') {
    await restoreOrderStock(Product, order.itemsSnapshot);
    if (order.paymentStatus === 'Paid') order.paymentStatus = 'Refunded';
  }
  if (orderStatus === 'Delivered' && order.paymentMethod === 'COD') {
    order.paymentStatus = 'Paid';
  }

  order.orderStatus = orderStatus;
  order.statusHistory.push({
    status: orderStatus,
    note: note || `Status updated to ${orderStatus} by admin.`,
  });
  await order.save();

  res.json({ success: true, message: `Order status updated to ${orderStatus}.`, order });
});

exports.getAllUsers = asyncHandler(async (req, res) => {
  const [users, orderCounts] = await Promise.all([
    User.find().sort({ createdAt: -1 }).lean(),
    Order.aggregate([
      { $group: { _id: '$userId', count: { $sum: 1 }, spent: { $sum: '$totals.grandTotal' } } },
    ]),
  ]);

  const statsMap = new Map(orderCounts.map((r) => [r._id.toString(), r]));
  res.json({
    success: true,
    users: users.map((u) => {
      const s = statsMap.get(u._id.toString());
      return {
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        phone: u.phone,
        isActive: u.isActive,
        createdAt: u.createdAt,
        orderCount: s ? s.count : 0,
        totalSpent: s ? Number(s.spent.toFixed(2)) : 0,
      };
    }),
  });
});

exports.toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError(404, 'User not found.');
  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError(400, 'You cannot deactivate your own admin account.');
  }

  user.isActive = !user.isActive;
  await user.save();
  res.json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    user: user.toSafeObject(),
  });
});
