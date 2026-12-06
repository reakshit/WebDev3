const express = require('express');
const auth = require('../controllers/authController');
const catalog = require('../controllers/catalogController');
const cart = require('../controllers/cartController');
const orders = require('../controllers/orderController');
const admin = require('../controllers/adminController');
const { protect, requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');
const v = require('../utils/validators');

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

// Auth & profile
router.post('/auth/register', validate(v.registerSchema), auth.register);
router.post('/auth/login', validate(v.loginSchema), auth.login);
router.post('/auth/logout', auth.logout);
router.post('/auth/forgot-password', validate(v.forgotPasswordSchema), auth.forgotPassword);
router.post('/auth/reset-password', validate(v.resetPasswordSchema), auth.resetPassword);
router.get('/auth/me', protect, auth.getMe);
router.put('/auth/profile', protect, validate(v.profileSchema), auth.updateProfile);
router.put('/auth/password', protect, validate(v.changePasswordSchema), auth.changePassword);

// Saved delivery addresses
router.get('/addresses', protect, auth.getAddresses);
router.post('/addresses', protect, validate(v.addressSchema), auth.createAddress);
router.put('/addresses/:id', protect, validate(v.addressSchema), auth.updateAddress);
router.patch('/addresses/:id/default', protect, auth.setDefaultAddress);
router.delete('/addresses/:id', protect, auth.deleteAddress);

// Categories
router.get('/categories', catalog.getCategories);
router.post('/categories', protect, requireAdmin, validate(v.categorySchema), catalog.createCategory);
router.put('/categories/:id', protect, requireAdmin, validate(v.categorySchema), catalog.updateCategory);
router.delete('/categories/:id', protect, requireAdmin, catalog.deleteCategory);

// Products & reviews
router.get('/products', catalog.getProducts);
router.get('/products/:id', catalog.getProductById);
router.post('/products', protect, requireAdmin, validate(v.productSchema), catalog.createProduct);
router.put('/products/:id', protect, requireAdmin, validate(v.productSchema), catalog.updateProduct);
router.delete('/products/:id', protect, requireAdmin, catalog.deleteProduct);
router.get('/products/:productId/reviews', catalog.getProductReviews);
router.post('/products/:productId/reviews', protect, validate(v.reviewSchema), catalog.upsertReview);
router.delete('/products/:productId/reviews/:reviewId', protect, catalog.deleteReview);

// Persisted cart & wishlist
router.get('/cart', protect, cart.getCart);
router.post('/cart/items', protect, validate(v.cartItemSchema), cart.addToCart);
router.patch('/cart/items/:itemId', protect, validate(v.updateCartQtySchema), cart.updateCartItem);
router.delete('/cart/items/:itemId', protect, cart.removeCartItem);
router.delete('/cart', protect, cart.clearCart);
router.get('/wishlist', protect, cart.getWishlist);
router.post('/wishlist/toggle/:productId', protect, cart.toggleWishlist);

// Customer orders
router.get('/orders', protect, orders.getMyOrders);
router.post('/orders', protect, validate(v.createOrderSchema), orders.createOrder);
router.get('/orders/:id', protect, orders.getOrderById);
router.patch('/orders/:id/cancel', protect, orders.cancelMyOrder);

// Admin portal
router.get('/admin/stats', protect, requireAdmin, admin.getDashboardStats);
router.get('/admin/orders', protect, requireAdmin, admin.getAllOrders);
router.patch('/admin/orders/:id/status', protect, requireAdmin, validate(v.updateOrderStatusSchema), admin.updateOrderStatus);
router.get('/admin/users', protect, requireAdmin, admin.getAllUsers);
router.patch('/admin/users/:id/toggle-active', protect, requireAdmin, admin.toggleUserStatus);

module.exports = router;
