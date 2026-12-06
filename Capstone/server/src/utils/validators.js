const { z } = require('zod');

const str = (min = 1, max = 120) => z.string().trim().min(min).max(max);

module.exports = {
  registerSchema: z.object({
    name: str(2, 80),
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z.string().min(6, 'Password must be at least 6 characters').max(100),
    phone: z.string().trim().max(25).optional().default(''),
  }),

  loginSchema: z.object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),

  profileSchema: z.object({
    name: str(2, 80),
    phone: z.string().trim().max(25).optional().default(''),
    avatarUrl: z.string().trim().max(500).optional().default(''),
  }),

  changePasswordSchema: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
  }),

  forgotPasswordSchema: z.object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
  }),

  resetPasswordSchema: z.object({
    token: str(10, 200),
    newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
  }),

  addressSchema: z.object({
    label: str(1, 40).optional().default('Home'),
    fullName: str(2, 80),
    phone: str(6, 25),
    street: str(4, 200),
    city: str(2, 80),
    state: str(2, 80),
    postalCode: str(3, 20),
    country: str(2, 80).default('India'),
    isDefault: z.boolean().optional().default(false),
  }),

  categorySchema: z.object({
    name: str(2, 60),
    description: z.string().trim().max(300).optional().default(''),
    image: z.string().trim().max(500).optional().default(''),
  }),

  productSchema: z.object({
    name: str(2, 140),
    description: str(10, 2500),
    brand: z.string().trim().max(80).optional().default('Velora Studio'),
    price: z.coerce.number().min(0),
    compareAtPrice: z
      .union([z.coerce.number().min(0), z.null(), z.literal('')])
      .optional()
      .transform((val) => (val === '' || val == null ? null : Number(val))),
    images: z.array(str(1, 500)).min(1, 'At least one image URL is required'),
    categoryId: str(1, 60),
    stock: z.coerce.number().int().min(0),
    variants: z
      .array(
        z.object({
          size: z.string().trim().max(30).optional().default(''),
          color: z.string().trim().max(30).optional().default(''),
          sku: z.string().trim().max(50).optional().default(''),
          stock: z.coerce.number().int().min(0).default(0),
        })
      )
      .optional()
      .default([]),
    status: z.enum(['active', 'draft', 'archived']).optional().default('active'),
    featured: z.boolean().optional().default(false),
  }),

  cartItemSchema: z.object({
    productId: str(1, 60),
    quantity: z.coerce.number().int().min(1).max(99),
    selectedSize: z.string().trim().max(30).optional().default(''),
    selectedColor: z.string().trim().max(30).optional().default(''),
  }),

  updateCartQtySchema: z.object({
    quantity: z.coerce.number().int().min(1).max(99),
  }),

  reviewSchema: z.object({
    rating: z.coerce.number().int().min(1).max(5),
    comment: str(5, 800),
  }),

  createOrderSchema: z.object({
    addressId: str(1, 60),
    paymentMethod: z.enum(['SandboxCard', 'SandboxUPI', 'COD']),
    simulateOutcome: z.enum(['success', 'fail']).optional().default('success'),
  }),

  updateOrderStatusSchema: z.object({
    orderStatus: z.enum(['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']),
    note: z.string().trim().max(250).optional().default(''),
  }),
};
