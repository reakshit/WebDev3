import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight } from 'lucide-react';
import { orderService } from '../services/orderService';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate, FALLBACK_IMAGE } from '../utils/formatters';

const STATUS_FILTERS = ['all', 'Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    orderService
      .getMyOrders(statusFilter)
      .then((res) => {
        if (active) setOrders(res.orders || []);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-sand/50 pb-5 dark:border-taupe/35 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-espresso dark:text-cream">My Orders</h1>
          <p className="mt-1 text-sm text-taupe dark:text-sand/75">
            Track live fulfillment status and review past purchases.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-taupe text-white dark:bg-roseaccent dark:text-night'
                  : 'border border-sand/70 bg-white text-espresso/80 hover:bg-wheat/35 dark:border-taupe/40 dark:bg-[#2b2223] dark:text-sand dark:hover:bg-[#352a2b]'
              }`}
            >
              {st === 'all' ? 'All Orders' : st}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingState message="Loading your order history..." />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders found"
            description={
              statusFilter === 'all'
                ? 'You have not placed any orders yet.'
                : `You have no orders with status "${statusFilter}".`
            }
            actionLabel="Start Shopping"
            actionTo="/products"
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order._id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand/40 pb-4 dark:border-taupe/30">
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
                        Order #
                      </p>
                      <p className="font-bold text-espresso dark:text-cream">{order.orderNumber}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
                        Date
                      </p>
                      <p className="font-medium text-espresso/85 dark:text-sand">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
                        Total
                      </p>
                      <p className="price-tabular font-bold text-espresso dark:text-cream">
                        {formatCurrency(order.totals?.grandTotal)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={order.paymentStatus} type="payment" />
                    <StatusBadge status={order.orderStatus} />
                  </div>
                </div>

                <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-3">
                    {order.itemsSnapshot.slice(0, 3).map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2.5">
                        <img
                          src={item.image || FALLBACK_IMAGE}
                          alt={item.name}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMAGE;
                          }}
                          className="h-12 w-12 rounded-lg bg-wheat/30 object-cover dark:bg-night/60"
                        />
                        <div className="text-xs">
                          <p className="max-w-[180px] truncate font-semibold text-espresso dark:text-cream">
                            {item.name}
                          </p>
                          <p className="text-taupe dark:text-sand/75">
                            Qty {item.quantity} • {formatCurrency(item.unitPrice)}
                          </p>
                        </div>
                      </div>
                    ))}
                    {order.itemsSnapshot.length > 3 && (
                      <span className="text-xs font-semibold text-taupe dark:text-sand/75">
                        +{order.itemsSnapshot.length - 3} more
                      </span>
                    )}
                  </div>

                  <Link to={`/orders/${order._id}`} className="btn-secondary shrink-0">
                    View & Track
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
