import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag, Star, Check } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency, FALLBACK_IMAGE } from '../utils/formatters';

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const navigate = useNavigate();

  const saved = isInWishlist(product._id);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;

  const primaryImage = product.images?.[0] || FALLBACK_IMAGE;
  const secondaryImage = product.images?.[1] || primaryImage;
  const uniqueColors = [...new Set((product.variants || []).map((v) => v.color).filter(Boolean))];

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    setAdding(true);
    try {
      const firstVariant = product.variants?.[0];
      const ok = await addToCart({
        productId: product._id,
        quantity: 1,
        selectedSize: firstVariant?.size || '',
        selectedColor: firstVariant?.color || '',
      });
      if (!ok) {
        navigate('/login');
      } else {
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1400);
      }
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const ok = await toggleWishlist(product._id);
    if (!ok) {
      navigate('/login');
    }
  };

  return (
    <Link
      to={`/products/${product._id}`}
      className="group card flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-taupe/60 hover:shadow-[0_14px_30px_-10px_rgba(121,100,101,0.22)] dark:hover:border-sand/50 dark:hover:shadow-[0_14px_30px_-10px_rgba(0,0,0,0.65)]"
    >
      <div className="relative aspect-[5/4] overflow-hidden border-b border-sand/35 bg-wheat/20 dark:border-taupe/30 dark:bg-night/60">
        <img
          src={primaryImage}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className={`h-full w-full object-cover transition-all duration-500 ${
            secondaryImage !== primaryImage
              ? 'group-hover:scale-105 group-hover:opacity-0'
              : 'group-hover:scale-105'
          }`}
        />

        {secondaryImage !== primaryImage && (
          <img
            src={secondaryImage}
            alt={`${product.name} alternate view`}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100"
          />
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {outOfStock && (
            <span className="rounded-full bg-espresso/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cream backdrop-blur-sm">
              Sold Out
            </span>
          )}
          {lowStock && (
            <span className="rounded-full bg-wheat px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-espresso shadow-sm">
              Only {product.stock} left
            </span>
          )}
          {hasDiscount && !outOfStock && (
            <span className="rounded-full bg-tea px-2.5 py-1 text-[10px] font-bold tracking-wide text-espresso shadow-sm">
              -{discountPercent}%
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition ${
            saved
              ? 'bg-roseaccent text-white'
              : 'bg-white/90 text-taupe hover:scale-105 hover:bg-white hover:text-roseaccent dark:bg-espresso/90 dark:text-sand dark:hover:bg-espresso'
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-bold uppercase tracking-wider text-roseaccent">
            {product.categoryId?.name || product.brand || 'Velora'}
          </span>
          {product.numReviews > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-wheat/45 px-2 py-0.5 font-semibold text-espresso dark:bg-taupe/35 dark:text-wheat">
              <Star className="h-3 w-3 fill-roseaccent text-roseaccent" />
              {product.averageRating.toFixed(1)}
            </span>
          ) : (
            <span className="text-[10px] font-medium text-taupe/80 dark:text-sand/65">
              {product.brand}
            </span>
          )}
        </div>

        <h3 className="mt-1.5 line-clamp-2 min-h-[2.6rem] text-[15px] font-bold leading-snug text-espresso transition group-hover:text-taupe dark:text-cream dark:group-hover:text-wheat">
          {product.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-taupe dark:text-sand/75">
          {product.description}
        </p>

        {uniqueColors.length > 0 && (
          <p className="mt-2.5 text-[11px] font-medium text-taupe/80 dark:text-sand/65">
            {uniqueColors.length} {uniqueColors.length === 1 ? 'finish' : 'finishes'}:{' '}
            <span className="text-espresso dark:text-wheat">
              {uniqueColors.slice(0, 2).join(', ')}
            </span>
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-sand/35 pt-3.5 dark:border-taupe/30">
          <div className="price-tabular flex items-baseline gap-2">
            <span className="text-base font-extrabold text-espresso dark:text-cream">
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-taupe/70 line-through dark:text-sand/50">
                {formatCurrency(product.compareAtPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={outOfStock || adding}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              justAdded
                ? 'bg-tea text-espresso'
                : 'bg-taupe text-white hover:bg-roseaccent disabled:cursor-not-allowed disabled:bg-sand/40 disabled:text-taupe dark:bg-roseaccent dark:text-night dark:hover:bg-wheat dark:disabled:bg-taupe/30 dark:disabled:text-sand/50'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Added
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" />
                {outOfStock ? 'Sold Out' : adding ? 'Adding...' : 'Add'}
              </>
            )}
          </button>
        </div>
      </div>
    </Link>
  );
}
