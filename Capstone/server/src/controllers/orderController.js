const Address = require('../models/Address');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const {
  AppError,
  asyncHandler,
  calculateTotals,
  restoreOrderStock,
  generateOrderNumber,
  generatePaymentRef,
} = require('../utils/helpers');

exports.createOrder = asyncHandler(async (req, res) => {
  const { addressId, paymentMethod, simulateOutcome = 'success' } = req.body;

  const address = await Address.findOne({ _id: addressId, userId: req.user._id });
  if (!address) throw new AppError(404, 'Selected delivery address was not found.');

  const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');
  const activeItems = (cart?.items || []).filter(
    (item) => item.productId && item.productId.status === 'active'
  );
  if (activeItems.length === 0) throw new AppError(400, 'Your shopping cart is empty.');

  for (const item of activeItems) {
    if (item.productId.stock < item.quantity) {
      throw new AppError(
        400,
        `Insufficient stock for "${item.productId.name}". Available: ${item.productId.stock}.`
      );
    }
  }

  if (paymentMethod !== 'COD' && simulateOutcome === 'fail') {
    return res.status(402).json({
      success: false,
      paymentStatus: 'Failed',
      message: 'Mock sandbox payment declined. Your cart and stock were not charged — please retry.',
    });
  }

  const decremented = [];
  try {
    for (const item of activeItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId._id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
      if (!updated) {
        throw new AppError(409, `Stock changed for "${item.productId.name}". Please review cart.`);
      }
      decremented.push({ productId: item.productId._id, quantity: item.quantity });
    }
  } catch (err) {
    await restoreOrderStock(Product, decremented);
    throw err;
  }

  const totals = calculateTotals(
    activeItems.map((i) => ({ unitPrice: i.productId.price, quantity: i.quantity }))
  );

  const itemsSnapshot = activeItems.map((i) => ({
    productId: i.productId._id,
    name: i.productId.name,
    image: i.productId.images[0],
    unitPrice: i.productId.price,
    quantity: i.quantity,
    selectedSize: i.selectedSize,
    selectedColor: i.selectedColor,
    lineTotal: Number((i.productId.price * i.quantity).toFixed(2)),
  }));

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    userId: req.user._id,
    addressSnapshot: {
      label: address.label,
      fullName: address.fullName,
      phone: address.phone,
      street: address.street,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
    },
    itemsSnapshot,
    totals: {
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      tax: totals.tax,
      grandTotal: totals.grandTotal,
    },
    paymentMethod,
    paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Paid',
    paymentRef: generatePaymentRef(paymentMethod),
    orderStatus: 'Placed',
    statusHistory: [
      {
        status: 'Placed',
        note:
          paymentMethod === 'COD'
            ? 'Order placed with Cash on Delivery.'
            : `Order placed via mock ${paymentMethod} sandbox.`,
      },
    ],
  });

  cart.items = [];
  await cart.save();
  res.status(201).json({ success: true, message: 'Order placed successfully!', order });
});

exports.getMyOrders = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.status && req.query.status !== 'all') filter.orderStatus = req.query.status;

  const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, orders });
});

exports.getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('userId', 'name email').lean();
  if (!order) throw new AppError(404, 'Order not found.');

  const isOwner = order.userId._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError(403, 'You do not have permission to view this order.');
  }
  res.json({ success: true, order });
});

exports.cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, userId: req.user._id });
  if (!order) throw new AppError(404, 'Order not found.');
  if (!['Placed', 'Confirmed'].includes(order.orderStatus)) {
    throw new AppError(400, `Order cannot be cancelled once it is "${order.orderStatus}".`);
  }

  await restoreOrderStock(Product, order.itemsSnapshot);
  order.orderStatus = 'Cancelled';
  if (order.paymentStatus === 'Paid') order.paymentStatus = 'Refunded';
  order.statusHistory.push({ status: 'Cancelled', note: 'Cancelled by customer.' });
  await order.save();

  res.json({ success: true, message: 'Order cancelled and stock restored.', order });
});
