import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, ShoppingBag, Minus, Plus, Trash2, ArrowRight, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, FALLBACK_IMAGE } from '../utils/formatters';

export default function CartDrawer() {
  const { isAuthenticated } = useAuth();
  const { cart, drawerOpen, closeDrawer, updateQuantity, removeItem } = useCart();
  const [updatingId, setUpdatingId] = useState(null);
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  const { totals } = cart;
  const threshold = totals.freeShippingThreshold || 1999;
  const remaining = Math.max(0, threshold - totals.subtotal);
  const progressPct = Math.min(100, Math.round((totals.subtotal / threshold) * 100));

  const handleQty = async (item, nextQty) => {
    if (nextQty < 1 || nextQty > item.product.stock) return;
    setUpdatingId(item._id);
    try {
      await updateQuantity(item._id, nextQty);
    } catch (err) {
      toast.error(err.message || 'Could not update quantity.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleNavigate = (path) => {
    closeDrawer();
    navigate(path);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-night/60 backdrop-blur-[2px] transition-opacity"
        onClick={closeDrawer}
      />

      <aside className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl dark:border-l dark:border-taupe/40 dark:bg-night">
        <div className="flex items-center justify-between border-b border-sand/50 px-6 py-4 dark:border-taupe/35">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-taupe dark:text-roseaccent" />
            <h2 className="text-lg font-extrabold text-espresso dark:text-cream">
              Your Bag ({cart.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="rounded-xl p-2 text-taupe transition hover:bg-wheat/40 hover:text-espresso dark:text-sand dark:hover:bg-espresso dark:hover:text-white"
            aria-label="Close bag drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isAuthenticated && cart.items.length > 0 && (
          <div className="border-b border-sand/40 bg-wheat/25 px-6 py-3 dark:border-taupe/30 dark:bg-espresso/80">
            <div className="flex items-center gap-2 text-xs font-medium text-espresso dark:text-wheat">
              <Truck className="h-4 w-4 text-roseaccent" />
              {remaining > 0 ? (
                <span>
                  Add <strong className="price-tabular">{formatCurrency(remaining)}</strong> more for
                  free India delivery
                </span>
              ) : (
                <span className="font-semibold text-taupe dark:text-tea">
                  Complimentary shipping across India unlocked!
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sand/40 dark:bg-taupe/30">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  remaining === 0 ? 'bg-tea' : 'bg-roseaccent'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {!isAuthenticated ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-wheat/45 text-taupe dark:bg-espresso dark:text-sand">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-4 text-base font-bold text-espresso dark:text-cream">
                Sign in to view your bag
              </p>
              <p className="mt-1 text-xs text-taupe dark:text-sand/75">
                Your shopping bag is synced securely to your Velora account.
              </p>
              <button
                type="button"
                onClick={() => handleNavigate('/login')}
                className="btn-primary mt-5"
              >
                Sign In
              </button>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-wheat/45 text-taupe dark:bg-espresso dark:text-sand">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-4 text-base font-bold text-espresso dark:text-cream">
                Your bag is empty
              </p>
              <p className="mt-1 text-xs text-taupe dark:text-sand/75">
                Explore curated audio, apparel, and workspace essentials.
              </p>
              <button
                type="button"
                onClick={() => handleNavigate('/products')}
                className="btn-primary mt-5"
              >
                Explore Products
              </button>
            </div>
          ) : (
            <div className="divide-y divide-sand/35 dark:divide-taupe/30">
              {cart.items.map((item) => (
                <div key={item._id} className="flex gap-4 py-4">
                  <Link
                    to={`/products/${item.product._id}`}
                    onClick={closeDrawer}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-sand/40 bg-wheat/20 dark:border-taupe/30 dark:bg-espresso"
                  >
                    <img
                      src={item.product.images?.[0] || FALLBACK_IMAGE}
                      alt={item.product.name}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/products/${item.product._id}`}
                          onClick={closeDrawer}
                          className="line-clamp-1 text-sm font-bold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
                        >
                          {item.product.name}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-taupe dark:text-sand/75">
                          {[item.selectedSize, item.selectedColor].filter(Boolean).join(' • ') ||
                            'Standard'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item._id)}
                        className="rounded-lg p-1 text-taupe/70 hover:bg-roseaccent/15 hover:text-roseaccent"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-sand/60 bg-white dark:border-taupe/40 dark:bg-espresso">
                        <button
                          type="button"
                          disabled={item.quantity <= 1 || updatingId === item._id}
                          onClick={() => handleQty(item, item.quantity - 1)}
                          className="p-1.5 text-taupe hover:text-espresso disabled:opacity-40 dark:text-sand dark:hover:text-white"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-espresso dark:text-cream">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.product.stock || updatingId === item._id}
                          onClick={() => handleQty(item, item.quantity + 1)}
                          className="p-1.5 text-taupe hover:text-espresso disabled:opacity-40 dark:text-sand dark:hover:text-white"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="price-tabular text-sm font-extrabold text-espresso dark:text-cream">
                        {formatCurrency(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {isAuthenticated && cart.items.length > 0 && (
          <div className="border-t border-sand/50 bg-white/80 p-6 dark:border-taupe/35 dark:bg-espresso/90">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-taupe dark:text-sand/80">
                <span>Subtotal</span>
                <span className="price-tabular font-semibold text-espresso dark:text-cream">
                  {formatCurrency(totals.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-taupe/80 dark:text-sand/70">
                <span>GST (18%) &amp; shipping calculated at checkout</span>
                <span className="price-tabular font-semibold text-espresso dark:text-wheat">
                  Est. {formatCurrency(totals.grandTotal)}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleNavigate('/cart')}
                className="btn-secondary w-full"
              >
                View Full Bag
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('/checkout')}
                className="btn-primary w-full"
              >
                Checkout
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
