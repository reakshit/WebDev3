import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle, MapPin, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import { orderService } from '../services/orderService';
import LoadingState from '../components/LoadingState';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import { formatCurrency, formatDateTime, FALLBACK_IMAGE } from '../utils/formatters';

const TRACKING_STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    try {
      const res = await orderService.getOrderById(id);
      setOrder(res.order);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const res = await orderService.cancelOrder(order._id);
      setOrder(res.order);
      toast.success('Order cancelled and stock restored.');
    } catch (err) {
      toast.error(err.message || 'Could not cancel order.');
    } finally {
      setCancelling(false);
      setConfirmCancelOpen(false);
    }
  };

  if (loading) return <LoadingState message="Loading order details..." fullScreen />;

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-espresso dark:text-cream">Order not found</h2>
        <Link to="/orders" className="btn-primary mt-6">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const currentStepIndex = TRACKING_STEPS.indexOf(order.orderStatus);
  const canCancel = ['Placed', 'Confirmed'].includes(order.orderStatus);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/orders"
        className="inline-flex items-center gap-2 text-sm font-medium text-taupe hover:text-espresso dark:text-sand/75 dark:hover:text-cream"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Orders
      </Link>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-espresso dark:text-cream sm:text-3xl">
            Order {order.orderNumber}
          </h1>
          <p className="mt-1 text-sm text-taupe dark:text-sand/75">
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <StatusBadge status={order.orderStatus} />
          {canCancel && (
            <button
              type="button"
              onClick={() => setConfirmCancelOpen(true)}
              className="btn-danger py-2 text-xs"
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>

      <section className="card mt-6 p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
          Fulfillment Progress
        </h2>

        {order.orderStatus === 'Cancelled' ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-roseaccent/60 bg-roseaccent/15 p-4 text-sm text-[#7c2e33] dark:border-roseaccent/40 dark:bg-roseaccent/20 dark:text-roseaccent">
            <XCircle className="h-5 w-5 shrink-0 text-roseaccent" />
            <span>This order was cancelled. Inventory has been restored.</span>
          </div>
        ) : (
          <div className="relative mt-7">
            <div className="absolute left-[12.5%] right-[12.5%] top-4 hidden h-1 rounded-full bg-sand/50 dark:bg-taupe/30 sm:block">
              <div
                className="h-full rounded-full bg-tea transition-all duration-500"
                style={{
                  width: `${
                    currentStepIndex <= 0
                      ? 0
                      : (currentStepIndex / (TRACKING_STEPS.length - 1)) * 100
                  }%`,
                }}
              />
            </div>

            <div className="relative grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-2">
              {TRACKING_STEPS.map((step, idx) => {
                const reached = idx <= currentStepIndex;
                return (
                  <div key={step} className="flex flex-col items-center text-center">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                        reached
                          ? 'border-taupe bg-tea text-espresso shadow-sm dark:border-tea dark:bg-tea dark:text-night'
                          : 'border-sand bg-white text-taupe dark:border-taupe/50 dark:bg-[#2b2223] dark:text-sand/60'
                      }`}
                    >
                      {reached ? <CheckCircle2 className="h-5 w-5" /> : idx + 1}
                    </div>
                    <span
                      className={`mt-2 text-xs font-semibold ${
                        reached ? 'text-espresso dark:text-cream' : 'text-taupe/70 dark:text-sand/55'
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {order.statusHistory?.length > 0 && (
          <div className="mt-6 border-t border-sand/50 pt-4 dark:border-taupe/35">
            <p className="text-xs font-bold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
              Timeline History
            </p>
            <ul className="mt-3 space-y-2 text-xs">
              {[...order.statusHistory].reverse().map((entry, idx) => (
                <li key={idx} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-espresso/85 dark:text-sand">
                    <strong className="text-espresso dark:text-cream">{entry.status}:</strong>{' '}
                    {entry.note}
                  </span>
                  <span className="text-taupe/80 dark:text-sand/60">
                    {formatDateTime(entry.updatedAt)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-lg font-bold text-espresso dark:text-cream">Items Ordered</h2>
          <div className="mt-4 divide-y divide-sand/40 dark:divide-taupe/30">
            {order.itemsSnapshot.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div className="flex items-center gap-4">
                  <img
                    src={item.image || FALLBACK_IMAGE}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="h-16 w-16 rounded-xl bg-wheat/30 object-cover dark:bg-night/60"
                  />
                  <div>
                    <Link
                      to={`/products/${item.productId}`}
                      className="text-sm font-bold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-taupe dark:text-sand/75">
                      Qty {item.quantity} × {formatCurrency(item.unitPrice)}
                      {item.selectedSize ? ` • ${item.selectedSize}` : ''}
                      {item.selectedColor ? ` • ${item.selectedColor}` : ''}
                    </p>
                  </div>
                </div>
                <span className="price-tabular text-sm font-bold text-espresso dark:text-cream">
                  {formatCurrency(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-espresso dark:text-cream">
              <MapPin className="h-4 w-4 text-roseaccent dark:text-wheat" />
              Shipping Address
            </h3>
            <div className="mt-3 text-xs leading-relaxed text-taupe dark:text-sand/80">
              <p className="font-bold text-espresso dark:text-cream">
                {order.addressSnapshot?.fullName}
              </p>
              <p>{order.addressSnapshot?.street}</p>
              <p>
                {order.addressSnapshot?.city}, {order.addressSnapshot?.state}{' '}
                {order.addressSnapshot?.postalCode}
              </p>
              <p>{order.addressSnapshot?.country}</p>
              <p className="mt-1 text-taupe/80 dark:text-sand/60">
                {order.addressSnapshot?.phone}
              </p>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-espresso dark:text-cream">
              <CreditCard className="h-4 w-4 text-roseaccent dark:text-wheat" />
              Payment &amp; Summary
            </h3>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-taupe dark:text-sand/75">Method</span>
                <span className="font-semibold text-espresso dark:text-cream">
                  {order.paymentMethod}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-taupe dark:text-sand/75">Payment Status</span>
                <StatusBadge status={order.paymentStatus} type="payment" />
              </div>
              <div className="flex items-center justify-between border-t border-sand/40 pt-2 dark:border-taupe/30">
                <span className="text-taupe dark:text-sand/75">Subtotal</span>
                <span className="price-tabular font-medium text-espresso dark:text-cream">
                  {formatCurrency(order.totals?.subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-taupe dark:text-sand/75">Shipping</span>
                <span className="price-tabular font-medium text-espresso dark:text-cream">
                  {order.totals?.shippingFee === 0
                    ? 'Free'
                    : formatCurrency(order.totals?.shippingFee)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-taupe dark:text-sand/75">GST (18%)</span>
                <span className="price-tabular font-medium text-espresso dark:text-cream">
                  {formatCurrency(order.totals?.tax)}
                </span>
              </div>
              <div className="price-tabular flex items-center justify-between border-t border-sand/50 pt-2 text-sm font-extrabold text-espresso dark:border-taupe/35 dark:text-cream">
                <span>Grand Total</span>
                <span>{formatCurrency(order.totals?.grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmCancelOpen}
        title="Cancel this order?"
        message="Cancelling this order will release reserved stock and mark paid sandbox transactions as refunded."
        confirmLabel="Yes, Cancel Order"
        loading={cancelling}
        onConfirm={handleCancelOrder}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </div>
  );
}
