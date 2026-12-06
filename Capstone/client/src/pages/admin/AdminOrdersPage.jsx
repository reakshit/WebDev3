import { useEffect, useState } from 'react';
import { Search, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { useDebounce } from '../../hooks/useDebounce';
import AdminLayout from '../../components/AdminLayout';
import LoadingState from '../../components/LoadingState';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';

const ORDER_STATUSES = ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const debouncedSearch = useDebounce(search, 300);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await adminService.getAllOrders({
        status: statusFilter,
        search: debouncedSearch,
      });
      setOrders(res.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, debouncedSearch]);

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await adminService.updateOrderStatus(orderId, { orderStatus: newStatus });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      toast.success(`Order updated to ${newStatus}`);
    } catch (err) {
      toast.error(err.message || 'Could not update order status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminLayout
      title="Order Management"
      subtitle="Review customer orders, inspect payment status, and advance fulfillment stages."
    >
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe dark:text-sand/65" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order # or customer..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-auto"
          >
            <option value="all">All Statuses</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingState message="Loading orders..." />
        ) : orders.length === 0 ? (
          <p className="py-10 text-center text-sm text-taupe dark:text-sand/75">
            No orders match your filter.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-sand/50 text-xs font-bold uppercase tracking-wider text-taupe/80 dark:border-taupe/35 dark:text-sand/60">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Update / View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/35 dark:divide-taupe/25">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-wheat/20 dark:hover:bg-night/40">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-espresso dark:text-cream">{order.orderNumber}</p>
                      <p className="text-xs text-taupe dark:text-sand/75">
                        {formatDate(order.createdAt)}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <p className="font-semibold text-espresso dark:text-cream">
                        {order.userId?.name || order.addressSnapshot?.fullName}
                      </p>
                      <p className="text-taupe dark:text-sand/75">{order.userId?.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-medium text-espresso/85 dark:text-sand">
                          {order.paymentMethod}
                        </span>
                        <StatusBadge status={order.paymentStatus} type="payment" />
                      </div>
                    </td>
                    <td className="price-tabular py-3 pr-4 font-bold text-espresso dark:text-cream">
                      {formatCurrency(order.totals?.grandTotal)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={order.orderStatus} />
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <select
                          value={order.orderStatus}
                          disabled={
                            updatingId === order._id || order.orderStatus === 'Cancelled'
                          }
                          onChange={(e) => handleStatusChange(order._id, e.target.value)}
                          className="rounded-lg border border-sand bg-white px-2.5 py-1.5 text-xs font-semibold text-espresso disabled:opacity-50 dark:border-taupe/50 dark:bg-night dark:text-cream"
                          aria-label={`Change status for ${order.orderNumber}`}
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <Link
                          to={`/orders/${order._id}`}
                          className="rounded-lg p-1.5 text-taupe hover:bg-wheat/50 hover:text-espresso dark:text-sand dark:hover:bg-night dark:hover:text-cream"
                          title="View order details"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
