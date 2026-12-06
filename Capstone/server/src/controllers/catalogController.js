const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Review = require('../models/Review');
const { AppError, asyncHandler, slugify } = require('../utils/helpers');

async function generateUniqueProductSlug(name, excludeId = null) {
  const base = slugify(name) || 'product';
  let candidate = base;
  let suffix = 1;
  while (await Product.exists({ slug: candidate, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}

async function recalculateProductRating(productId) {
  const [stats] = await Review.aggregate([
    { $match: { productId } },
    { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.findByIdAndUpdate(productId, {
    averageRating: stats ? Number(stats.avg.toFixed(1)) : 0,
    numReviews: stats ? stats.count : 0,
  });
}

// --- Categories ---
exports.getCategories = asyncHandler(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  res.json({
    success: true,
    categories: categories.map((c) => ({ ...c, productCount: countMap.get(c._id.toString()) || 0 })),
  });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.name);
  if (await Category.exists({ $or: [{ name: new RegExp(`^${req.body.name}$`, 'i') }, { slug }] })) {
    throw new AppError(409, 'A category with this name already exists.');
  }
  const category = await Category.create({ ...req.body, slug });
  res.status(201).json({ success: true, message: 'Category created successfully.', category });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError(404, 'Category not found.');

  const slug = slugify(req.body.name);
  const duplicate = await Category.exists({
    _id: { $ne: category._id },
    $or: [{ name: new RegExp(`^${req.body.name}$`, 'i') }, { slug }],
  });
  if (duplicate) throw new AppError(409, 'Another category with this name already exists.');

  Object.assign(category, { ...req.body, slug });
  await category.save();
  res.json({ success: true, message: 'Category updated successfully.', category });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError(404, 'Category not found.');

  const linked = await Product.countDocuments({ categoryId: category._id });
  if (linked > 0) {
    throw new AppError(409, `Cannot delete "${category.name}" while ${linked} product(s) use it.`);
  }
  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted successfully.' });
});

// --- Products ---
exports.getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    inStock,
    featured,
    status,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};
  if (status && status !== 'all') filter.status = status;
  else if (!status) filter.status = 'active';

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { brand: regex }];
  }

  if (category && category !== 'all') {
    if (mongoose.isValidObjectId(category)) {
      filter.categoryId = category;
    } else {
      const catDoc = await Category.findOne({ slug: String(category).toLowerCase() });
      if (!catDoc) {
        return res.json({
          success: true,
          products: [],
          pagination: { total: 0, page: 1, limit: Number(limit), totalPages: 0 },
        });
      }
      filter.categoryId = catDoc._id;
    }
  }

  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (inStock === 'true') filter.stock = { $gt: 0 };
  if (featured === 'true') filter.featured = true;

  const sortOptions = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { averageRating: -1, numReviews: -1 },
  };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name slug')
      .sort(sortOptions[sort] || sortOptions.newest)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

exports.getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id) ? { _id: id } : { slug: id };
  const product = await Product.findOne(query).populate('categoryId', 'name slug').lean();
  if (!product) throw new AppError(404, 'Product not found.');

  const reviews = await Review.find({ productId: product._id })
    .populate('userId', 'name avatarUrl')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, product, reviews });
});

exports.createProduct = asyncHandler(async (req, res) => {
  if (!(await Category.exists({ _id: req.body.categoryId }))) {
    throw new AppError(400, 'Selected category does not exist.');
  }
  const slug = await generateUniqueProductSlug(req.body.name);
  const product = await Product.create({ ...req.body, slug });
  await product.populate('categoryId', 'name slug');
  res.status(201).json({ success: true, message: 'Product created successfully.', product });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError(404, 'Product not found.');
  if (!(await Category.exists({ _id: req.body.categoryId }))) {
    throw new AppError(400, 'Selected category does not exist.');
  }

  if (req.body.name !== product.name) {
    product.slug = await generateUniqueProductSlug(req.body.name, product._id);
  }
  Object.assign(product, req.body);
  await product.save();
  await product.populate('categoryId', 'name slug');
  res.json({ success: true, message: 'Product updated successfully.', product });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError(404, 'Product not found.');
  await Review.deleteMany({ productId: product._id });
  res.json({ success: true, message: 'Product deleted successfully.' });
});

// --- Reviews ---
exports.getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ productId: req.params.productId })
    .populate('userId', 'name avatarUrl')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, reviews });
});

exports.upsertReview = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) throw new AppError(404, 'Product not found.');

  const review = await Review.findOneAndUpdate(
    { userId: req.user._id, productId: product._id },
    { rating: req.body.rating, comment: req.body.comment },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('userId', 'name avatarUrl');

  await recalculateProductRating(product._id);
  res.status(201).json({ success: true, message: 'Review submitted successfully.', review });
});

exports.deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.reviewId);
  if (!review) throw new AppError(404, 'Review not found.');

  const isOwner = review.userId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError(403, 'You can only delete your own reviews.');
  }

  const { productId } = review;
  await review.deleteOne();
  await recalculateProductRating(productId);
  res.json({ success: true, message: 'Review deleted successfully.' });
});
