import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  ClipboardList,
  Users,
  ArrowLeft,
} from 'lucide-react';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products & Stock', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/users', label: 'Customers', icon: Users },
];

export default function AdminLayout({ title, subtitle, actions, children }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-4">
          <div className="card p-4">
            <p className="px-3 text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/70">
              Admin Portal
            </p>
            <nav className="mt-3 space-y-1">
              {ADMIN_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-taupe text-white dark:bg-roseaccent dark:text-night dark:font-semibold'
                          : 'text-espresso hover:bg-wheat/40 dark:text-sand dark:hover:bg-night/60 dark:hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className="mt-4 border-t border-sand/40 pt-3 dark:border-taupe/35">
              <Link
                to="/products"
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-taupe hover:bg-wheat/35 hover:text-espresso dark:text-sand/80 dark:hover:bg-night/60 dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Storefront
              </Link>
            </div>
          </div>
        </aside>

        <main className="min-w-0 space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-extrabold text-espresso dark:text-cream">{title}</h1>
              {subtitle && (
                <p className="mt-1 text-sm text-taupe dark:text-sand/80">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
