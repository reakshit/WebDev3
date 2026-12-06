import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import { orderService } from '../services/orderService';
import LoadingState from '../components/LoadingState';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (order) return;
    orderService
      .getOrderById(id)
      .then((res) => setOrder(res.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id, order]);

  if (loading) return <LoadingState message="Loading order confirmation..." fullScreen />;

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-espresso dark:text-cream">Order not found</h2>
        <Link to="/orders" className="btn-primary mt-6">
          View My Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-tea text-espresso dark:bg-tea/20 dark:text-tea">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-5 text-3xl font-extrabold text-espresso dark:text-cream">
          Order Confirmed!
        </h1>
        <p className="mt-2 text-sm text-taupe dark:text-sand/80">
          Thank you for shopping with Velora. Your order{' '}
          <strong className="text-espresso dark:text-cream">{order.orderNumber}</strong> has been
          placed.
        </p>

        <div className="mt-6 grid gap-4 rounded-2xl border border-sand/60 bg-wheat/20 p-5 text-left text-sm dark:border-taupe/40 dark:bg-night/60 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
              Payment Simulation
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="font-semibold text-espresso dark:text-cream">
                {order.paymentMethod}
              </span>
              <StatusBadge status={order.paymentStatus} type="payment" />
            </div>
            <p className="mt-1 text-xs text-taupe dark:text-sand/75">
              Ref: {order.paymentRef}
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
              Order Status &amp; Date
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <StatusBadge status={order.orderStatus} />
              <span className="text-xs text-taupe dark:text-sand/75">
                {formatDateTime(order.createdAt)}
              </span>
            </div>
            <p className="price-tabular mt-1 text-sm font-extrabold text-espresso dark:text-cream">
              Total: {formatCurrency(order.totals?.grandTotal)}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to={`/orders/${order._id}`} className="btn-primary">
            <Package className="h-4 w-4" />
            Track Order Details
          </Link>
          <Link to="/products" className="btn-secondary">
            Continue Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
