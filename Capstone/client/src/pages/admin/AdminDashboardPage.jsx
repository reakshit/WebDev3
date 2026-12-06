import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, ShoppingBag, Package, Users, AlertTriangle, ArrowRight } from 'lucide-react';
import { adminService } from '../../services/adminService';
import AdminLayout from '../../components/AdminLayout';
import LoadingState from '../../components/LoadingState';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboardStats()
      .then((res) => setStats(res.stats))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout
      title="Store Overview"
      subtitle="Sales summary, order pipeline, and low-stock inventory alerts."
      actions={
        <Link to="/admin/products/new" className="btn-primary">
          + Add Product
        </Link>
      }
    >
      {loading ? (
        <LoadingState message="Loading analytics..." />
      ) : !stats ? (
        <div className="card p-6 text-sm text-[#7c2e33] dark:text-roseaccent">
          Could not load dashboard metrics.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
                <span>Total Revenue</span>
                <IndianRupee className="h-4 w-4 text-espresso dark:text-tea" />
              </div>
              <p className="price-tabular mt-2 text-2xl font-extrabold text-espresso dark:text-cream">
                {formatCurrency(stats.totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-taupe dark:text-sand/75">
                Excludes cancelled orders
              </p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
                <span>Total Orders</span>
                <ShoppingBag className="h-4 w-4 text-roseaccent dark:text-wheat" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-espresso dark:text-cream">
                {stats.totalOrders}
              </p>
              <p className="mt-1 text-xs text-taupe dark:text-sand/75">
                {stats.statusBreakdown?.Placed || 0} awaiting confirmation
              </p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
                <span>Catalogue Size</span>
                <Package className="h-4 w-4 text-taupe dark:text-sand" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-espresso dark:text-cream">
                {stats.totalProducts}
              </p>
              <p className="mt-1 text-xs text-taupe dark:text-sand/75">
                Across {stats.totalCategories} categories
              </p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-taupe/80 dark:text-sand/60">
                <span>Customers</span>
                <Users className="h-4 w-4 text-espresso dark:text-roseaccent" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-espresso dark:text-cream">
                {stats.totalCustomers}
              </p>
              <p className="mt-1 text-xs text-taupe dark:text-sand/75">
                Registered buyer accounts
              </p>
            </div>
          </div>

          <section className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Order Pipeline Breakdown
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: 'Placed', color: 'border-wheat bg-wheat/55 text-espresso dark:border-wheat/35 dark:bg-wheat/15 dark:text-wheat' },
                { label: 'Confirmed', color: 'border-sand bg-sand/45 text-espresso dark:border-sand/35 dark:bg-sand/15 dark:text-sand' },
                { label: 'Shipped', color: 'border-taupe/40 bg-taupe/15 text-espresso dark:border-taupe/45 dark:bg-taupe/25 dark:text-cream' },
                { label: 'Delivered', color: 'border-tea bg-tea/80 text-espresso dark:border-tea/35 dark:bg-tea/20 dark:text-tea' },
                { label: 'Cancelled', color: 'border-roseaccent/60 bg-roseaccent/20 text-[#7c2e33] dark:border-roseaccent/40 dark:bg-roseaccent/20 dark:text-roseaccent' },
              ].map((st) => (
                <div key={st.label} className={`rounded-xl border px-4 py-3 ${st.color}`}>
                  <p className="text-xs font-semibold opacity-80">{st.label}</p>
                  <p className="price-tabular mt-1 text-xl font-extrabold">
                    {stats.statusBreakdown?.[st.label] || 0}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-espresso dark:text-cream">Recent Orders</h2>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-roseaccent hover:text-espresso dark:text-wheat dark:hover:text-tea"
                >
                  Manage all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-4 divide-y divide-sand/35 dark:divide-taupe/25">
                {stats.recentOrders.length === 0 ? (
                  <p className="py-4 text-sm text-taupe dark:text-sand/75">
                    No orders placed yet.
                  </p>
                ) : (
                  stats.recentOrders.map((order) => (
                    <div
                      key={order._id}
                      className="flex items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-espresso dark:text-cream">
                          {order.orderNumber}
                        </p>
                        <p className="text-taupe dark:text-sand/75">
                          {order.userId?.name || 'Customer'} • {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={order.orderStatus} />
                        <span className="price-tabular font-bold text-espresso dark:text-cream">
                          {formatCurrency(order.totals?.grandTotal)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-espresso dark:text-cream">
                  <AlertTriangle className="h-4 w-4 text-roseaccent dark:text-wheat" />
                  Low Stock Alerts (≤ 5)
                </h2>
                <Link
                  to="/admin/products"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-roseaccent hover:text-espresso dark:text-wheat dark:hover:text-tea"
                >
                  Restock <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-4 divide-y divide-sand/35 dark:divide-taupe/25">
                {stats.lowStockProducts.length === 0 ? (
                  <p className="py-4 text-sm text-taupe dark:text-sand/75">
                    All active products are well stocked.
                  </p>
                ) : (
                  stats.lowStockProducts.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div>
                        <Link
                          to={`/admin/products/${item._id}/edit`}
                          className="font-bold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
                        >
                          {item.name}
                        </Link>
                        <p className="text-taupe dark:text-sand/75">{item.categoryId?.name}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          item.stock === 0
                            ? 'bg-roseaccent/20 text-[#7c2e33] dark:bg-roseaccent/20 dark:text-roseaccent'
                            : 'bg-wheat text-espresso dark:bg-wheat/20 dark:text-wheat'
                        }`}
                      >
                        {item.stock === 0 ? 'Out of stock' : `${item.stock} left`}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
