import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, Minus, Plus, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import LoadingState from '../components/LoadingState';
import { formatCurrency, FALLBACK_IMAGE } from '../utils/formatters';

export default function CartPage() {
  const { cart, cartLoading, updateQuantity, removeItem, clearCart } = useCart();
  const [updatingId, setUpdatingId] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const navigate = useNavigate();

  if (cartLoading) return <LoadingState message="Loading your shopping cart..." fullScreen />;

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping cart is empty"
          description="Looks like you haven't added any curated items yet. Explore our catalogue to get started."
          actionLabel="Browse Catalogue"
          actionTo="/products"
        />
      </div>
    );
  }

  const handleQtyChange = async (item, newQty) => {
    if (newQty < 1 || newQty > item.product.stock) return;
    setUpdatingId(item._id);
    try {
      await updateQuantity(item._id, newQty);
    } catch (err) {
      toast.error(err.message || 'Could not update quantity.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      await removeItem(itemToDelete._id);
    } catch (err) {
      toast.error(err.message || 'Could not remove item.');
    } finally {
      setItemToDelete(null);
    }
  };

  const handleConfirmClear = async () => {
    try {
      await clearCart();
      toast.success('Cart cleared.');
    } catch (err) {
      toast.error(err.message || 'Could not clear cart.');
    } finally {
      setConfirmClearOpen(false);
    }
  };

  const { totals } = cart;
  const threshold = totals.freeShippingThreshold || 1999;
  const remainingForFreeShipping = Math.max(0, threshold - totals.subtotal);
  const progressPct = Math.min(100, Math.round((totals.subtotal / threshold) * 100));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4 border-b border-sand/50 pb-5 dark:border-taupe/35">
        <div>
          <h1 className="text-3xl font-extrabold text-espresso dark:text-cream">Shopping Cart</h1>
          <p className="mt-1 text-sm text-taupe dark:text-sand/75">
            {cart.itemCount} item{cart.itemCount === 1 ? '' : 's'} saved to your account
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmClearOpen(true)}
          className="text-sm font-semibold text-roseaccent hover:text-[#7c2e33] dark:text-roseaccent dark:hover:text-sand"
        >
          Clear Cart
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {cart.items.map((item) => (
            <div
              key={item._id}
              className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4">
                <Link
                  to={`/products/${item.product._id}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-wheat/30 dark:bg-night/60"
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

                <div>
                  <Link
                    to={`/products/${item.product._id}`}
                    className="text-base font-bold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
                  >
                    {item.product.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs text-taupe dark:text-sand/75">
                    {item.selectedSize && (
                      <span className="rounded-md bg-wheat/45 px-2 py-0.5 font-medium text-espresso dark:bg-night/70 dark:text-sand">
                        Size: {item.selectedSize}
                      </span>
                    )}
                    {item.selectedColor && (
                      <span className="rounded-md bg-wheat/45 px-2 py-0.5 font-medium text-espresso dark:bg-night/70 dark:text-sand">
                        Color: {item.selectedColor}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-bold text-espresso dark:text-cream">
                    {formatCurrency(item.product.price)}
                    <span className="ml-2 text-xs font-normal text-taupe/80 dark:text-sand/60">
                      ({item.product.stock} in stock)
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="inline-flex items-center rounded-xl border border-sand bg-white dark:border-taupe/50 dark:bg-night/70">
                  <button
                    type="button"
                    disabled={item.quantity <= 1 || updatingId === item._id}
                    onClick={() => handleQtyChange(item, item.quantity - 1)}
                    className="p-2 text-taupe hover:text-espresso disabled:opacity-40 dark:text-sand dark:hover:text-cream"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-bold text-espresso dark:text-cream">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={item.quantity >= item.product.stock || updatingId === item._id}
                    onClick={() => handleQtyChange(item, item.quantity + 1)}
                    className="p-2 text-taupe hover:text-espresso disabled:opacity-40 dark:text-sand dark:hover:text-cream"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="price-tabular w-24 text-right text-sm font-extrabold text-espresso dark:text-cream">
                  {formatCurrency(item.lineTotal)}
                </div>

                <button
                  type="button"
                  onClick={() => setItemToDelete(item)}
                  className="rounded-lg p-2 text-taupe hover:bg-roseaccent/15 hover:text-[#7c2e33] dark:hover:bg-roseaccent/20 dark:hover:text-roseaccent"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="card h-fit space-y-5 p-6 lg:sticky lg:top-28">
          <h2 className="text-lg font-bold text-espresso dark:text-cream">Order Summary</h2>

          <div className="rounded-xl border border-sand/60 bg-wheat/25 p-3.5 dark:border-taupe/40 dark:bg-night/60">
            {remainingForFreeShipping > 0 ? (
              <p className="text-xs font-medium text-espresso dark:text-wheat">
                Add <strong className="price-tabular">{formatCurrency(remainingForFreeShipping)}</strong>{' '}
                more to unlock free shipping across India!
              </p>
            ) : (
              <p className="text-xs font-semibold text-espresso dark:text-tea">
                You have unlocked complimentary pan-India shipping!
              </p>
            )}
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sand/50 dark:bg-taupe/30">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  remainingForFreeShipping === 0
                    ? 'bg-tea dark:bg-tea'
                    : 'bg-roseaccent dark:bg-wheat'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-taupe dark:text-sand/80">
              <span>Subtotal</span>
              <span className="price-tabular font-semibold text-espresso dark:text-cream">
                {formatCurrency(totals.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-taupe dark:text-sand/80">
              <span>Shipping</span>
              <span className="price-tabular font-semibold text-espresso dark:text-cream">
                {totals.shippingFee === 0 ? 'Free' : formatCurrency(totals.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-taupe dark:text-sand/80">
              <span>Estimated GST (18%)</span>
              <span className="price-tabular font-semibold text-espresso dark:text-cream">
                {formatCurrency(totals.tax)}
              </span>
            </div>
            <div className="price-tabular flex justify-between border-t border-sand/50 pt-3 text-base font-extrabold text-espresso dark:border-taupe/35 dark:text-cream">
              <span>Total</span>
              <span>{formatCurrency(totals.grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="btn-primary w-full py-3.5"
          >
            Proceed to Checkout
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(itemToDelete)}
        title="Remove item from cart?"
        message={`Remove "${itemToDelete?.product?.name}" from your shopping cart?`}
        confirmLabel="Remove"
        onConfirm={handleConfirmDelete}
        onCancel={() => setItemToDelete(null)}
      />

      <ConfirmModal
        isOpen={confirmClearOpen}
        title="Clear entire cart?"
        message="This will remove all items currently in your shopping cart."
        confirmLabel="Clear Cart"
        onConfirm={handleConfirmClear}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
