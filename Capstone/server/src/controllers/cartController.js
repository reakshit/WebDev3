const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const { AppError, asyncHandler, calculateTotals } = require('../utils/helpers');

async function buildCartResponse(userId) {
  let cart = await Cart.findOne({ userId }).populate({
    path: 'items.productId',
    select: 'name slug price compareAtPrice images stock status brand variants',
  });

  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }

  const activeItems = cart.items.filter((i) => i.productId && i.productId.status === 'active');
  if (activeItems.length !== cart.items.length) {
    cart.items = activeItems;
    await cart.save();
  }

  const items = activeItems.map((i) => ({
    _id: i._id,
    quantity: i.quantity,
    selectedSize: i.selectedSize,
    selectedColor: i.selectedColor,
    product: i.productId,
    lineTotal: Number((i.productId.price * i.quantity).toFixed(2)),
  }));

  const totals = calculateTotals(
    items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity }))
  );

  return {
    id: cart._id,
    items,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    totals,
  };
}

exports.getCart = asyncHandler(async (req, res) => {
  res.json({ success: true, cart: await buildCartResponse(req.user._id) });
});

exports.addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity, selectedSize = '', selectedColor = '' } = req.body;
  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') throw new AppError(404, 'Product is unavailable.');
  if (product.stock < 1) throw new AppError(400, 'This product is currently out of stock.');

  const cart = (await Cart.findOne({ userId: req.user._id })) || new Cart({ userId: req.user._id, items: [] });
  const existing = cart.items.find(
    (i) =>
      i.productId.toString() === productId &&
      i.selectedSize === selectedSize &&
      i.selectedColor === selectedColor
  );

  const targetQty = existing ? existing.quantity + quantity : quantity;
  if (targetQty > product.stock) {
    throw new AppError(400, `Only ${product.stock} unit(s) available in stock.`);
  }

  if (existing) existing.quantity = Math.min(99, targetQty);
  else cart.items.push({ productId, quantity, selectedSize, selectedColor });

  await cart.save();
  res.status(201).json({
    success: true,
    message: 'Item added to cart.',
    cart: await buildCartResponse(req.user._id),
  });
});

exports.updateCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  const item = cart?.items.id(req.params.itemId);
  if (!item) throw new AppError(404, 'Cart item not found.');

  const product = await Product.findById(item.productId);
  if (!product || product.status !== 'active') throw new AppError(400, 'Product is unavailable.');
  if (req.body.quantity > product.stock) {
    throw new AppError(400, `Only ${product.stock} unit(s) available in stock.`);
  }

  item.quantity = req.body.quantity;
  await cart.save();
  res.json({ success: true, message: 'Cart updated.', cart: await buildCartResponse(req.user._id) });
});

exports.removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  const item = cart?.items.id(req.params.itemId);
  if (!item) throw new AppError(404, 'Cart item not found.');

  item.deleteOne();
  await cart.save();
  res.json({
    success: true,
    message: 'Item removed from cart.',
    cart: await buildCartResponse(req.user._id),
  });
});

exports.clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ userId: req.user._id }, { $set: { items: [] } }, { upsert: true });
  res.json({ success: true, message: 'Cart cleared.', cart: await buildCartResponse(req.user._id) });
});

exports.getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ userId: req.user._id }).populate({
    path: 'productIds',
    match: { status: 'active' },
    populate: { path: 'categoryId', select: 'name slug' },
  });
  if (!wishlist) wishlist = await Wishlist.create({ userId: req.user._id, productIds: [] });

  res.json({ success: true, products: wishlist.productIds || [] });
});

exports.toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') throw new AppError(404, 'Product not found.');

  const wishlist =
    (await Wishlist.findOne({ userId: req.user._id })) ||
    new Wishlist({ userId: req.user._id, productIds: [] });

  const idx = wishlist.productIds.findIndex((id) => id.toString() === productId);
  const added = idx === -1;
  if (added) wishlist.productIds.push(productId);
  else wishlist.productIds.splice(idx, 1);

  await wishlist.save();
  await wishlist.populate({
    path: 'productIds',
    match: { status: 'active' },
    populate: { path: 'categoryId', select: 'name slug' },
  });

  res.json({
    success: true,
    added,
    message: added ? 'Added to wishlist.' : 'Removed from wishlist.',
    products: wishlist.productIds || [],
  });
});
