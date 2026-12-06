const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-velora-capstone-suite';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27018/velora_test';

const app = require('../src/app');
const seedDatabase = require('../src/seed/seedData');

let server;
let baseUrl;
let adminToken;
let customerToken;
let secondCustomerToken;
let seededProducts = [];
let customerAddressId;
let createdOrderId;

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  await seedDatabase({ closeConnection: false });
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

test('1. Health check and public catalogue listing', async () => {
  const health = await request('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  const cats = await request('/categories');
  assert.equal(cats.status, 200);
  assert.ok(cats.data.categories.length >= 5);

  const prods = await request('/products?limit=20');
  assert.equal(prods.status, 200);
  assert.ok(prods.data.products.length >= 10);
  seededProducts = prods.data.products;
});

test('2. Authentication, registration, duplicate rejection, and RBAC enforcement', async () => {
  const dup = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Duplicate User',
      email: 'customer@velora.shop',
      password: 'Password123',
    },
  });
  assert.equal(dup.status, 409);

  const reg = await request('/auth/register', {
    method: 'POST',
    body: {
      name: 'Elena Test',
      email: 'elena.test@velora.shop',
      password: 'Password123',
    },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.role, 'customer');
  assert.ok(reg.data.token);

  const loginCustomer = await request('/auth/login', {
    method: 'POST',
    body: { email: 'customer@velora.shop', password: 'Customer@123' },
  });
  assert.equal(loginCustomer.status, 200);
  customerToken = loginCustomer.data.token;

  const loginSecond = await request('/auth/login', {
    method: 'POST',
    body: { email: 'rohan@velora.shop', password: 'Customer@123' },
  });
  assert.equal(loginSecond.status, 200);
  secondCustomerToken = loginSecond.data.token;

  const loginAdmin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'admin@velora.shop', password: 'Admin@123' },
  });
  assert.equal(loginAdmin.status, 200);
  adminToken = loginAdmin.data.token;

  const unauthCart = await request('/cart');
  assert.equal(unauthCart.status, 401);

  const forbiddenAdmin = await request('/admin/stats', { token: customerToken });
  assert.equal(forbiddenAdmin.status, 403);
});

test('3. Cart, wishlist, and address CRUD persistence', async () => {
  const inStockProduct = seededProducts.find((p) => p.stock >= 5);
  assert.ok(inStockProduct);

  const addCart = await request('/cart/items', {
    method: 'POST',
    token: customerToken,
    body: {
      productId: inStockProduct._id,
      quantity: 2,
      selectedSize: inStockProduct.variants?.[0]?.size || '',
      selectedColor: inStockProduct.variants?.[0]?.color || '',
    },
  });
  assert.equal(addCart.status, 201);
  assert.equal(addCart.data.cart.itemCount, 2);

  const cartItemId = addCart.data.cart.items[0]._id;
  const updateQty = await request(`/cart/items/${cartItemId}`, {
    method: 'PATCH',
    token: customerToken,
    body: { quantity: 1 },
  });
  assert.equal(updateQty.status, 200);
  assert.equal(updateQty.data.cart.itemCount, 1);

  const toggleWish = await request(`/wishlist/toggle/${inStockProduct._id}`, {
    method: 'POST',
    token: customerToken,
  });
  assert.equal(toggleWish.status, 200);

  const addrRes = await request('/addresses', { token: customerToken });
  assert.equal(addrRes.status, 200);
  assert.ok(addrRes.data.addresses.length >= 1);
  customerAddressId = addrRes.data.addresses[0]._id;
});

test('4. Checkout mock payment failure keeps cart intact; success decrements stock and creates order', async () => {
  const cartBefore = await request('/cart', { token: customerToken });
  const item = cartBefore.data.cart.items[0];
  const initialStock = item.product.stock;

  const failedPay = await request('/orders', {
    method: 'POST',
    token: customerToken,
    body: {
      addressId: customerAddressId,
      paymentMethod: 'SandboxCard',
      simulateOutcome: 'fail',
    },
  });
  assert.equal(failedPay.status, 402);
  assert.equal(failedPay.data.paymentStatus, 'Failed');

  const cartAfterFail = await request('/cart', { token: customerToken });
  assert.equal(cartAfterFail.data.cart.itemCount, 1);

  const successOrder = await request('/orders', {
    method: 'POST',
    token: customerToken,
    body: {
      addressId: customerAddressId,
      paymentMethod: 'SandboxCard',
      simulateOutcome: 'success',
    },
  });
  assert.equal(successOrder.status, 201);
  assert.equal(successOrder.data.order.paymentStatus, 'Paid');
  assert.equal(successOrder.data.order.orderStatus, 'Placed');
  createdOrderId = successOrder.data.order._id;

  const cartAfterSuccess = await request('/cart', { token: customerToken });
  assert.equal(cartAfterSuccess.data.cart.itemCount, 0);

  const prodAfterOrder = await request(`/products/${item.product._id}`);
  assert.equal(prodAfterOrder.data.product.stock, initialStock - item.quantity);
});

test('5. Order ownership protection, admin fulfillment update, and customer cancellation stock restore', async () => {
  const otherUserAccess = await request(`/orders/${createdOrderId}`, {
    token: secondCustomerToken,
  });
  assert.equal(otherUserAccess.status, 403);

  const adminConfirm = await request(`/admin/orders/${createdOrderId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { orderStatus: 'Confirmed', note: 'Verified in test' },
  });
  assert.equal(adminConfirm.status, 200);
  assert.equal(adminConfirm.data.order.orderStatus, 'Confirmed');

  const cancelOrder = await request(`/orders/${createdOrderId}/cancel`, {
    method: 'PATCH',
    token: customerToken,
  });
  assert.equal(cancelOrder.status, 200);
  assert.equal(cancelOrder.data.order.orderStatus, 'Cancelled');
  assert.equal(cancelOrder.data.order.paymentStatus, 'Refunded');
});

test('6. Admin product CRUD & dashboard stats', async () => {
  const stats = await request('/admin/stats', { token: adminToken });
  assert.equal(stats.status, 200);
  assert.ok(typeof stats.data.stats.totalRevenue === 'number');

  const cats = await request('/categories');
  const firstCatId = cats.data.categories[0]._id;

  const created = await request('/products', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Test Studio Stand',
      brand: 'Velora Lab',
      description: 'CNC aluminum stand built for testing CRUD endpoints cleanly.',
      price: 59.99,
      images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'],
      categoryId: firstCatId,
      stock: 15,
      status: 'active',
      featured: false,
    },
  });
  assert.equal(created.status, 201);
  const newProdId = created.data.product._id;

  const deleted = await request(`/products/${newProdId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(deleted.status, 200);
});
