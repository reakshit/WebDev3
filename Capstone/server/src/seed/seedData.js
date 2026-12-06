const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Address = require('../models/Address');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Review = require('../models/Review');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const buildExtraProducts = require('./extraProducts');

async function seedDatabase({ closeConnection = true } = {}) {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Address.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
    Cart.deleteMany({}),
    Wishlist.deleteMany({}),
  ]);

  const [adminPasswordHash, customerPasswordHash] = await Promise.all([
    bcrypt.hash('Admin@123', 10),
    bcrypt.hash('Customer@123', 10),
  ]);

  const [adminUser, customerUser, secondCustomer] = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'admin@velora.shop',
      passwordHash: adminPasswordHash,
      role: 'admin',
      phone: '+91 98201 11223',
    },
    {
      name: 'Priya Sharma',
      email: 'customer@velora.shop',
      passwordHash: customerPasswordHash,
      role: 'customer',
      phone: '+91 98765 43210',
    },
    {
      name: 'Rohan Verma',
      email: 'rohan@velora.shop',
      passwordHash: customerPasswordHash,
      role: 'customer',
      phone: '+91 98112 77889',
    },
  ]);

  const defaultAddress = await Address.create({
    userId: customerUser._id,
    label: 'Home',
    fullName: 'Priya Sharma',
    phone: '+91 98765 43210',
    street: '42, 12th Main Road, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    country: 'India',
    isDefault: true,
  });

  await Address.create({
    userId: customerUser._id,
    label: 'Office',
    fullName: 'Priya Sharma',
    phone: '+91 98765 43210',
    street: '9th Floor, Prestige Tech Park, Outer Ring Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560103',
    country: 'India',
    isDefault: false,
  });

  const categories = await Category.create([
    {
      name: 'Audio & Tech',
      slug: 'audio-tech',
      description: 'Wireless headphones, mechanical keyboards, and minimalist desk electronics.',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Apparel',
      slug: 'apparel',
      description: 'Everyday heavyweight organic cotton basics and tailored outerwear.',
      image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Home & Living',
      slug: 'home-living',
      description: 'Warm lighting, ceramics, and tactile objects for calm spaces.',
      image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Carry & Travel',
      slug: 'carry-travel',
      description: 'Weather-resistant commuter backpacks, weekender duffels, and sleeves.',
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Workspace',
      slug: 'workspace',
      description: 'Ergonomic desk mats, monitor risers, and precision stationery.',
      image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
    },
  ]);

  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  const products = await Product.create([
    {
      name: 'Studio ANC Wireless Headphones',
      slug: 'studio-anc-wireless-headphones',
      brand: 'Velora Acoustics',
      description:
        'Flagship active noise-cancelling over-ear headphones engineered with 40mm beryllium drivers, 42-hour battery life, and memory-foam earcups.',
      price: 12999,
      compareAtPrice: 15999,
      images: [
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['audio-tech'],
      stock: 18,
      variants: [
        { size: 'One Size', color: 'Obsidian Black', sku: 'VLR-ANC-BLK', stock: 10 },
        { size: 'One Size', color: 'Warm Silver', sku: 'VLR-ANC-SLV', stock: 8 },
      ],
      status: 'active',
      featured: true,
    },
    {
      name: 'Keycraft 75% Mechanical Keyboard',
      slug: 'keycraft-75-mechanical-keyboard',
      brand: 'Velora Tech',
      description:
        'CNC-machined aluminum wireless mechanical keyboard featuring hot-swappable tactile switches, PBT keycaps, and multi-device Bluetooth 5.3.',
      price: 8999,
      compareAtPrice: 10499,
      images: [
        'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['audio-tech'],
      stock: 12,
      variants: [
        { size: '75% Layout', color: 'Graphite', sku: 'VLR-KB-GRP', stock: 7 },
        { size: '75% Layout', color: 'Chalk White', sku: 'VLR-KB-WHT', stock: 5 },
      ],
      status: 'active',
      featured: true,
    },
    {
      name: 'Pulse Smart Watch Series 3',
      slug: 'pulse-smart-watch-series-3',
      brand: 'Velora Tech',
      description:
        'Sapphire-crystal AMOLED fitness and UPI tap-ready companion with dual-band GPS, 7-day battery, and brushed titanium bezel.',
      price: 11499,
      compareAtPrice: null,
      images: [
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['audio-tech'],
      stock: 4,
      variants: [
        { size: '41mm', color: 'Midnight', sku: 'VLR-SW-41M', stock: 2 },
        { size: '45mm', color: 'Titanium', sku: 'VLR-SW-45T', stock: 2 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'Heavyweight Organic Cotton Hoodie',
      slug: 'heavyweight-organic-cotton-hoodie',
      brand: 'Velora Atelier',
      description:
        'Crafted from 460gsm brushed French terry Indian organic cotton with a relaxed boxy silhouette, double-lined hood, and reinforced rib cuffs.',
      price: 2999,
      compareAtPrice: 3699,
      images: [
        'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['apparel'],
      stock: 34,
      variants: [
        { size: 'S', color: 'Slate Charcoal', sku: 'VLR-HD-S-CHR', stock: 10 },
        { size: 'M', color: 'Slate Charcoal', sku: 'VLR-HD-M-CHR', stock: 14 },
        { size: 'L', color: 'Sandstone', sku: 'VLR-HD-L-SND', stock: 10 },
      ],
      status: 'active',
      featured: true,
    },
    {
      name: 'Merino Knit Crewneck Sweater',
      slug: 'merino-knit-crewneck-sweater',
      brand: 'Velora Atelier',
      description:
        'Fine-gauge extra-fine merino wool sweater engineered for breathable warmth across North and South Indian winters without bulk.',
      price: 4499,
      compareAtPrice: null,
      images: [
        'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['apparel'],
      stock: 22,
      variants: [
        { size: 'M', color: 'Oatmeal', sku: 'VLR-MK-M-OAT', stock: 12 },
        { size: 'L', color: 'Forest Navy', sku: 'VLR-MK-L-NVY', stock: 10 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'Minimalist Running Sneakers',
      slug: 'minimalist-running-sneakers',
      brand: 'Velora Motion',
      description:
        'Lightweight engineered-knit upper paired with nitrogen-infused midsole cushioning for daily city runs and all-day comfort.',
      price: 5499,
      compareAtPrice: 6499,
      images: [
        'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['apparel'],
      stock: 15,
      variants: [
        { size: 'UK 8', color: 'Crimson Red', sku: 'VLR-SN-8-RED', stock: 7 },
        { size: 'UK 9', color: 'Cloud White', sku: 'VLR-SN-9-WHT', stock: 8 },
      ],
      status: 'active',
      featured: true,
    },
    {
      name: 'Kyoto Ceramic Pour-Over Set',
      slug: 'kyoto-ceramic-pour-over-set',
      brand: 'Velora Home',
      description:
        'Wheel-thrown stoneware dripper and matching 500ml carafe finished in a speckled matte glaze. Ideal for Chikmagalur single-origin brews.',
      price: 2499,
      compareAtPrice: 2999,
      images: [
        'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['home-living'],
      stock: 27,
      variants: [
        { size: '500ml', color: 'Speckled Clay', sku: 'VLR-PO-CLY', stock: 15 },
        { size: '500ml', color: 'Matte Slate', sku: 'VLR-PO-SLT', stock: 12 },
      ],
      status: 'active',
      featured: true,
    },
    {
      name: 'Nordic Warm-Glow Desk Lamp',
      slug: 'nordic-warm-glow-desk-lamp',
      brand: 'Velora Home',
      description:
        'Anodized aluminum architectural lamp with stepless touch dimming (2700K-4500K), glare-free diffused lighting, and Indian Type-C power adapter.',
      price: 3999,
      compareAtPrice: null,
      images: [
        'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['home-living'],
      stock: 3,
      variants: [
        { size: 'Standard', color: 'Brushed Brass', sku: 'VLR-LP-BRS', stock: 2 },
        { size: 'Standard', color: 'Matte Black', sku: 'VLR-LP-BLK', stock: 1 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'Transit 24L Weatherproof Backpack',
      slug: 'transit-24l-weatherproof-backpack',
      brand: 'Velora Carry',
      description:
        'Monsoon-ready recycled ballistic Cordura nylon backpack with AquaGuard zippers, suspended 16-inch laptop vault, and luggage pass-through.',
      price: 6499,
      compareAtPrice: 7499,
      images: [
        'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['carry-travel'],
      stock: 19,
      variants: [
        { size: '24L', color: 'Charcoal', sku: 'VLR-BP-CHR', stock: 11 },
        { size: '24L', color: 'Olive Moss', sku: 'VLR-BP-OLV', stock: 8 },
      ],
      status: 'active',
      featured: true,
    },
    {
      name: 'Heritage Leather Weekender Duffel',
      slug: 'heritage-leather-weekender-duffel',
      brand: 'Velora Carry',
      description:
        'Full-grain vegetable-tanned leather travel duffel sized for domestic cabin baggage with solid brass hardware and detachable shoulder strap.',
      price: 11999,
      compareAtPrice: 13999,
      images: [
        'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['carry-travel'],
      stock: 8,
      variants: [
        { size: '40L', color: 'Cognac Tan', sku: 'VLR-DF-COG', stock: 5 },
        { size: '40L', color: 'Espresso', sku: 'VLR-DF-ESP', stock: 3 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'Walnut & Felt Desk Shelf Riser',
      slug: 'walnut-felt-desk-shelf-riser',
      brand: 'Velora Workspace',
      description:
        'Solid walnut monitor stand with integrated merino felt tray to organize keyboards, notebooks, and USB-C hubs.',
      price: 5499,
      compareAtPrice: null,
      images: [
        'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['workspace'],
      stock: 14,
      variants: [
        { size: '100cm Wide', color: 'Natural Walnut', sku: 'VLR-DS-WAL', stock: 14 },
      ],
      status: 'active',
      featured: false,
    },
    {
      name: 'Wool & Vegan Leather Desk Mat',
      slug: 'wool-vegan-leather-desk-mat',
      brand: 'Velora Workspace',
      description:
        'Extra-large acoustic desk pad combining soft merino wool felt with a stitched vegan leather wrist-rest edge for mouse precision.',
      price: 1799,
      compareAtPrice: 2199,
      images: [
        'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80',
      ],
      categoryId: catBySlug['workspace'],
      stock: 0,
      variants: [
        { size: '90x40cm', color: 'Heather Grey', sku: 'VLR-DM-GRY', stock: 0 },
      ],
      status: 'active',
      featured: false,
    },
    ...buildExtraProducts(catBySlug),
  ]);

  await Review.create([
    {
      userId: customerUser._id,
      productId: products[0]._id,
      rating: 5,
      comment: 'Crystal clear soundstage and the ANC completely blocks out Bangalore traffic and cafe noise. Worth every rupee.',
    },
    {
      userId: secondCustomer._id,
      productId: products[0]._id,
      rating: 4,
      comment: 'Super comfortable for long flights. Battery life easily exceeds 40 hours.',
    },
    {
      userId: customerUser._id,
      productId: products[3]._id,
      rating: 5,
      comment: 'Heavyweight cotton feels super premium and holds its shape after washing.',
    },
    {
      userId: secondCustomer._id,
      productId: products[6]._id,
      rating: 5,
      comment: 'Brews a balanced cup every morning and looks gorgeous on the kitchen counter.',
    },
  ]);

  await Product.findByIdAndUpdate(products[0]._id, { averageRating: 4.5, numReviews: 2 });
  await Product.findByIdAndUpdate(products[3]._id, { averageRating: 5.0, numReviews: 1 });
  await Product.findByIdAndUpdate(products[6]._id, { averageRating: 5.0, numReviews: 1 });

  await Order.create([
    {
      orderNumber: 'VLR-20261201-DEMO1',
      userId: customerUser._id,
      addressSnapshot: {
        label: defaultAddress.label,
        fullName: defaultAddress.fullName,
        phone: defaultAddress.phone,
        street: defaultAddress.street,
        city: defaultAddress.city,
        state: defaultAddress.state,
        postalCode: defaultAddress.postalCode,
        country: defaultAddress.country,
      },
      itemsSnapshot: [
        {
          productId: products[0]._id,
          name: products[0].name,
          image: products[0].images[0],
          unitPrice: products[0].price,
          quantity: 1,
          selectedSize: 'One Size',
          selectedColor: 'Obsidian Black',
          lineTotal: products[0].price,
        },
      ],
      totals: {
        subtotal: 12999,
        shippingFee: 0,
        tax: 2339.82,
        grandTotal: 15338.82,
      },
      paymentMethod: 'SandboxUPI',
      paymentStatus: 'Paid',
      paymentRef: 'SBX-UPI-88412',
      orderStatus: 'Delivered',
      statusHistory: [
        { status: 'Placed', note: 'Order placed via mock SandboxUPI.', updatedAt: new Date(Date.now() - 5 * 86400000) },
        { status: 'Confirmed', note: 'Verified and packed at Bengaluru hub.', updatedAt: new Date(Date.now() - 4 * 86400000) },
        { status: 'Shipped', note: 'Dispatched via BlueDart Express.', updatedAt: new Date(Date.now() - 2 * 86400000) },
        { status: 'Delivered', note: 'Delivered to Indiranagar address.', updatedAt: new Date(Date.now() - 1 * 86400000) },
      ],
    },
    {
      orderNumber: 'VLR-20261204-DEMO2',
      userId: secondCustomer._id,
      addressSnapshot: {
        label: 'Home',
        fullName: 'Rohan Verma',
        phone: '+91 98112 77889',
        street: '14 Pali Hill, Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400050',
        country: 'India',
      },
      itemsSnapshot: [
        {
          productId: products[8]._id,
          name: products[8].name,
          image: products[8].images[0],
          unitPrice: products[8].price,
          quantity: 1,
          selectedSize: '24L',
          selectedColor: 'Charcoal',
          lineTotal: products[8].price,
        },
      ],
      totals: {
        subtotal: 6499,
        shippingFee: 0,
        tax: 1169.82,
        grandTotal: 7668.82,
      },
      paymentMethod: 'SandboxCard',
      paymentStatus: 'Paid',
      paymentRef: 'SBX-CARD-99104',
      orderStatus: 'Shipped',
      statusHistory: [
        { status: 'Placed', note: 'Order placed via mock SandboxCard.', updatedAt: new Date(Date.now() - 2 * 86400000) },
        { status: 'Confirmed', note: 'Packed and labelled.', updatedAt: new Date(Date.now() - 1 * 86400000) },
        { status: 'Shipped', note: 'In transit to Mumbai hub.', updatedAt: new Date(Date.now() - 6 * 3600000) },
      ],
    },
  ]);

  await Wishlist.create({
    userId: customerUser._id,
    productIds: [products[1]._id, products[8]._id],
  });

  console.log('Seed completed successfully.');
  console.log('Admin demo:    admin@velora.shop / Admin@123');
  console.log('Customer demo: customer@velora.shop / Customer@123');

  if (closeConnection) {
    await mongoose.connection.close();
  }
}

if (require.main === module) {
  seedDatabase({ closeConnection: true }).catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = seedDatabase;
