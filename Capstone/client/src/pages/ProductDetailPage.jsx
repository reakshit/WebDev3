import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  Star,
  CheckCircle2,
  AlertCircle,
  Minus,
  Plus,
  Trash2,
  Truck,
  ShieldCheck,
  RotateCcw,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productService } from '../services/productService';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import LoadingState from '../components/LoadingState';
import ProductCard from '../components/ProductCard';
import { formatCurrency, formatDate, FALLBACK_IMAGE } from '../utils/formatters';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { addToCart, toggleWishlist, isInWishlist } = useCart();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await productService.getProductById(id);
      const prod = res.product;
      setProduct(prod);
      setReviews(res.reviews || []);
      const firstVariant = prod.variants?.[0];
      setSelectedSize(firstVariant?.size || '');
      setSelectedColor(firstVariant?.color || '');

      if (prod.categoryId?.slug) {
        productService
          .getProducts({ category: prod.categoryId.slug, limit: 5 })
          .then((relRes) => {
            const others = (relRes.products || []).filter((p) => p._id !== prod._id).slice(0, 4);
            setRelatedProducts(others);
          })
          .catch(() => {});
      }
    } catch (err) {
      setError(err.message || 'Could not load product.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    setActiveImageIndex(0);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  if (loading) return <LoadingState message="Loading product details..." fullScreen />;

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-roseaccent" />
        <h2 className="mt-4 text-2xl font-bold text-espresso dark:text-cream">
          Product Unavailable
        </h2>
        <p className="mt-2 text-sm text-taupe dark:text-sand/75">
          {error || 'This item could not be found.'}
        </p>
        <Link to="/products" className="btn-primary mt-6">
          Back to Shop
        </Link>
      </div>
    );
  }

  const saved = isInWishlist(product._id);
  const outOfStock = product.stock <= 0;
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;
  const uniqueSizes = [...new Set((product.variants || []).map((v) => v.size).filter(Boolean))];
  const uniqueColors = [...new Set((product.variants || []).map((v) => v.color).filter(Boolean))];

  const handleAddToCart = async () => {
    if (outOfStock) return;
    setAddingToCart(true);
    try {
      const ok = await addToCart({
        productId: product._id,
        quantity,
        selectedSize,
        selectedColor,
      });
      if (!ok) {
        navigate('/login');
      }
    } catch (err) {
      toast.error(err.message || 'Could not add item to cart.');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleWishlist = async () => {
    const ok = await toggleWishlist(product._id);
    if (!ok) navigate('/login');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (comment.trim().length < 5) {
      toast.error('Please write at least 5 characters for your review.');
      return;
    }

    setSubmittingReview(true);
    try {
      await productService.submitReview(product._id, { rating, comment });
      toast.success('Thank you! Your review has been saved.');
      setComment('');
      await loadProduct();
    } catch (err) {
      toast.error(err.message || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await productService.deleteReview(product._id, reviewId);
      toast.success('Review removed.');
      await loadProduct();
    } catch (err) {
      toast.error(err.message || 'Could not delete review.');
    }
  };

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-taupe dark:text-sand/75">
        <Link to="/" className="hover:text-espresso dark:hover:text-cream">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/products" className="hover:text-espresso dark:hover:text-cream">
          Products
        </Link>
        {product.categoryId && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link
              to={`/products?category=${product.categoryId.slug}`}
              className="hover:text-espresso dark:hover:text-cream"
            >
              {product.categoryId.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-semibold text-espresso dark:text-cream">
          {product.name}
        </span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <div className="group relative aspect-square overflow-hidden rounded-3xl border border-sand/60 bg-wheat/20 dark:border-taupe/40 dark:bg-[#2b2223]">
            <img
              src={product.images?.[activeImageIndex] || FALLBACK_IMAGE}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            {hasDiscount && !outOfStock && (
              <span className="absolute left-4 top-4 rounded-full bg-tea px-3 py-1 text-xs font-bold text-espresso shadow">
                Save {discountPct}%
              </span>
            )}
          </div>

          {product.images?.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                    activeImageIndex === idx
                      ? 'border-taupe ring-2 ring-taupe/20 dark:border-roseaccent dark:ring-roseaccent/25'
                      : 'border-sand/60 opacity-70 hover:opacity-100 dark:border-taupe/35'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-widest text-roseaccent dark:text-wheat">
            <span>{product.categoryId?.name || 'Collection'}</span>
            <span className="text-sand dark:text-taupe">•</span>
            <span className="text-taupe dark:text-sand/75">{product.brand}</span>
          </div>

          <h1 className="mt-2 text-3xl font-extrabold text-espresso dark:text-cream sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex items-center gap-4">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-4 w-4 ${
                    star <= Math.round(product.averageRating)
                      ? 'fill-roseaccent text-roseaccent dark:fill-wheat dark:text-wheat'
                      : 'text-sand/60 dark:text-taupe/50'
                  }`}
                />
              ))}
            </div>
            <span className="text-sm font-medium text-taupe dark:text-sand/75">
              {product.numReviews > 0
                ? `${product.averageRating.toFixed(1)} (${product.numReviews} review${
                    product.numReviews === 1 ? '' : 's'
                  })`
                : 'No reviews yet'}
            </span>
          </div>

          <div className="price-tabular mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-espresso dark:text-cream">
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-lg text-taupe/70 line-through dark:text-sand/50">
                {formatCurrency(product.compareAtPrice)}
              </span>
            )}
            <span className="text-xs font-medium text-taupe dark:text-sand/75">
              Excl. 18% GST
            </span>
          </div>

          <div className="mt-4">
            {outOfStock ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-roseaccent/15 px-3 py-1 text-xs font-semibold text-[#7c2e33] dark:bg-roseaccent/20 dark:text-roseaccent">
                <AlertCircle className="h-3.5 w-3.5" />
                Currently Out of Stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-tea/80 px-3 py-1 text-xs font-semibold text-espresso dark:bg-tea/20 dark:text-tea">
                <CheckCircle2 className="h-3.5 w-3.5" />
                In Stock ({product.stock} ready to ship)
              </span>
            )}
          </div>

          <p className="mt-6 text-sm leading-relaxed text-taupe dark:text-sand/85">
            {product.description}
          </p>

          {uniqueSizes.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-espresso/85 dark:text-cream/85">
                Size / Edition
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {uniqueSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                      selectedSize === size
                        ? 'border-taupe bg-taupe text-white shadow-sm dark:border-roseaccent dark:bg-roseaccent dark:text-night'
                        : 'border-sand bg-white text-espresso/85 hover:border-taupe dark:border-taupe/50 dark:bg-[#2b2223] dark:text-sand dark:hover:border-sand'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {uniqueColors.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-espresso/85 dark:text-cream/85">
                Colorway
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {uniqueColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                      selectedColor === color
                        ? 'border-taupe bg-taupe text-white shadow-sm dark:border-roseaccent dark:bg-roseaccent dark:text-night'
                        : 'border-sand bg-white text-espresso/85 hover:border-taupe dark:border-taupe/50 dark:bg-[#2b2223] dark:text-sand dark:hover:border-sand'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-sand bg-white dark:border-taupe/50 dark:bg-[#2b2223]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || outOfStock}
                className="p-3 text-taupe hover:text-espresso disabled:opacity-40 dark:text-sand dark:hover:text-cream"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold text-espresso dark:text-cream">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                disabled={quantity >= product.stock || outOfStock}
                className="p-3 text-taupe hover:text-espresso disabled:opacity-40 dark:text-sand dark:hover:text-cream"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={outOfStock || addingToCart}
              className="btn-primary flex-1 py-3.5"
            >
              <ShoppingBag className="h-4 w-4" />
              {outOfStock ? 'Out of Stock' : addingToCart ? 'Adding to Bag...' : 'Add to Bag'}
            </button>

            <button
              type="button"
              onClick={handleWishlist}
              className={`btn-secondary py-3.5 ${
                saved
                  ? 'border-roseaccent/60 bg-roseaccent/15 text-[#7c2e33] dark:border-roseaccent dark:bg-roseaccent/20 dark:text-roseaccent'
                  : ''
              }`}
              aria-label="Toggle wishlist"
            >
              <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
              {saved ? 'Saved' : 'Wishlist'}
            </button>
          </div>

          <div className="mt-8 grid gap-3 rounded-2xl border border-sand/60 bg-wheat/25 p-4 text-xs text-espresso/85 dark:border-taupe/40 dark:bg-[#2b2223]/75 dark:text-sand/85 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 shrink-0 text-taupe dark:text-wheat" />
              <span>Free shipping over ₹1,999</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-espresso dark:text-tea" />
              <span>UPI, Card &amp; COD</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 shrink-0 text-roseaccent dark:text-sand" />
              <span>Easy cancellation</span>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-16 border-t border-sand/50 pt-12 dark:border-taupe/35">
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            <h2 className="text-2xl font-extrabold text-espresso dark:text-cream">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-4 text-sm text-taupe dark:text-sand/75">
                No reviews yet. Be the first to share your thoughts on this product.
              </p>
            ) : (
              <div className="mt-6 space-y-4">
                {reviews.map((rev) => {
                  const canDelete = user && (rev.userId?._id === user.id || isAdmin);
                  return (
                    <div key={rev._id} className="card p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-espresso dark:text-cream">
                              {rev.userId?.name || 'Customer'}
                            </span>
                            <span className="text-xs text-taupe/80 dark:text-sand/60">
                              {formatDate(rev.createdAt)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`h-3.5 w-3.5 ${
                                  s <= rev.rating
                                    ? 'fill-roseaccent text-roseaccent dark:fill-wheat dark:text-wheat'
                                    : 'text-sand/60 dark:text-taupe/50'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev._id)}
                            className="rounded-lg p-1.5 text-taupe hover:bg-roseaccent/15 hover:text-[#7c2e33] dark:hover:bg-roseaccent/20 dark:hover:text-roseaccent"
                            title="Delete review"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-espresso/85 dark:text-cream/85">
                        {rev.comment}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card h-fit p-6">
            <h3 className="text-lg font-bold text-espresso dark:text-cream">Write a Review</h3>
            {isAuthenticated ? (
              <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                    Rating
                  </label>
                  <div className="mt-2 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRating(num)}
                        className="rounded-lg p-1 hover:bg-wheat/40 dark:hover:bg-[#352a2b]"
                        aria-label={`Rate ${num} stars`}
                      >
                        <Star
                          className={`h-6 w-6 ${
                            num <= rating
                              ? 'fill-roseaccent text-roseaccent dark:fill-wheat dark:text-wheat'
                              : 'text-sand/60 dark:text-taupe/50'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                    Your Review
                  </label>
                  <textarea
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share quality, fit, or performance details..."
                    className="input-field mt-1.5"
                    required
                  />
                </div>

                <button type="submit" disabled={submittingReview} className="btn-primary w-full">
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-taupe dark:text-sand/75">
                  Sign in to leave a verified customer review.
                </p>
                <Link to="/login" className="btn-primary w-full">
                  Sign In to Review
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-sand/50 pt-12 dark:border-taupe/35">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-roseaccent dark:text-wheat">
                More in {product.categoryId?.name}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-espresso dark:text-cream">
                You May Also Like
              </h2>
            </div>
            <Link
              to={`/products?category=${product.categoryId?.slug}`}
              className="text-sm font-semibold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
            >
              View department →
            </Link>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel._id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
