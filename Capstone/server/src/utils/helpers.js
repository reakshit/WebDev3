class AppError extends Error {
  constructor(statusCode, message, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

function slugify(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const FREE_SHIPPING_THRESHOLD = 1999;
const STANDARD_SHIPPING_FEE = 99;
const GST_RATE = 0.18;

function calculateTotals(items) {
  const subtotal = Number(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2)
  );
  const shippingFee =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const tax = Number((subtotal * GST_RATE).toFixed(2));
  const grandTotal = Number((subtotal + shippingFee + tax).toFixed(2));

  return {
    subtotal,
    shippingFee,
    tax,
    grandTotal,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  };
}

async function restoreOrderStock(Product, items) {
  for (const item of items) {
    await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } });
  }
}

function generateOrderNumber() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `VLR-${date}-${rand}`;
}

function generatePaymentRef(method) {
  const prefix = method === 'COD' ? 'COD' : 'SBX';
  const rand = Math.random().toString(36).substring(2, 10).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

module.exports = {
  AppError,
  asyncHandler,
  slugify,
  calculateTotals,
  restoreOrderStock,
  generateOrderNumber,
  generatePaymentRef,
};
