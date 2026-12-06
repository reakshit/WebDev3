import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  Search,
  User,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  Package,
  Store,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, wishlist, openDrawer } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : '/products');
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `relative py-1 text-sm font-medium transition ${
      isActive
        ? 'text-espresso dark:text-wheat font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-roseaccent'
        : 'text-taupe hover:text-espresso dark:text-sand/80 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-taupe px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-cream dark:border-b dark:border-taupe/40 dark:bg-espresso">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3 w-3 text-tea" />
          Complimentary pan-India shipping above <strong className="text-tea">₹1,999</strong>
          <span className="hidden text-sand/70 sm:inline">•</span>
          <span className="hidden text-wheat sm:inline">
            UPI, RuPay &amp; Cash on Delivery available
          </span>
        </span>
      </div>

      <div className="border-b border-sand/50 bg-cream/90 backdrop-blur-lg transition-colors duration-200 dark:border-taupe/35 dark:bg-night/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link to="/" className="group flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-taupe text-white shadow-sm transition group-hover:bg-roseaccent dark:bg-roseaccent dark:text-night dark:group-hover:bg-wheat">
                <Store className="h-4 w-4" />
              </span>
              <div className="flex flex-col">
                <span className="font-display text-lg font-extrabold leading-none tracking-tight text-espresso dark:text-cream">
                  VELORA
                </span>
                <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-taupe dark:text-sand/70">
                  Studio India
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-6 md:flex">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/products" className={navLinkClass}>
                Shop All
              </NavLink>
              {isAuthenticated && (
                <NavLink to="/orders" className={navLinkClass}>
                  My Orders
                </NavLink>
              )}
              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                      isActive
                        ? 'border-roseaccent bg-wheat text-espresso dark:border-roseaccent/60 dark:bg-roseaccent/25 dark:text-wheat'
                        : 'border-sand bg-wheat/50 text-espresso hover:bg-wheat dark:border-taupe/50 dark:bg-espresso dark:text-wheat dark:hover:bg-taupe/40'
                    }`
                  }
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-taupe dark:text-tea" />
                  Admin Portal
                </NavLink>
              )}
            </nav>
          </div>

          <form onSubmit={handleSearch} className="hidden max-w-sm flex-1 lg:flex">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe/70 dark:text-sand/60" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search headphones, linen shirts, lamps..."
                className="w-full rounded-full border border-sand/60 bg-white py-2 pl-10 pr-4 text-sm text-espresso placeholder:text-taupe/60 transition focus:border-taupe focus:outline-none focus:ring-2 focus:ring-taupe/15 dark:border-taupe/40 dark:bg-espresso dark:text-cream dark:placeholder:text-sand/50 dark:focus:border-roseaccent dark:focus:ring-roseaccent/25"
              />
            </div>
          </form>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-full p-2.5 text-taupe transition hover:bg-wheat/50 hover:text-espresso dark:text-wheat dark:hover:bg-espresso dark:hover:text-tea"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <Link
              to="/wishlist"
              className="relative rounded-full p-2.5 text-taupe transition hover:bg-wheat/50 hover:text-espresso dark:text-sand dark:hover:bg-espresso dark:hover:text-white"
              aria-label="Wishlist"
              title="Wishlist"
            >
              <Heart className="h-5 w-5" />
              {wishlist.length > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-roseaccent px-1 text-[10px] font-bold text-white shadow-sm">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="relative rounded-full p-2.5 text-taupe transition hover:bg-wheat/50 hover:text-espresso dark:text-sand dark:hover:bg-espresso dark:hover:text-white"
              aria-label="Open Shopping Bag"
              title="Shopping Bag"
            >
              <ShoppingBag className="h-5 w-5" />
              {cart.itemCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-taupe px-1 text-[10px] font-bold text-white shadow-sm dark:bg-tea dark:text-night">
                  {cart.itemCount}
                </span>
              )}
            </button>

            {isAuthenticated ? (
              <div className="hidden items-center gap-1.5 pl-1 md:flex">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-full border border-sand/70 bg-white px-3 py-1.5 text-sm font-semibold text-espresso transition hover:border-taupe hover:bg-wheat/30 dark:border-taupe/50 dark:bg-espresso dark:text-cream dark:hover:border-sand/70"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-taupe text-[11px] font-bold text-white dark:bg-roseaccent dark:text-night">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[96px] truncate">{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full p-2 text-taupe transition hover:bg-roseaccent/20 hover:text-[#a14147] dark:text-sand/80 dark:hover:bg-roseaccent/20 dark:hover:text-roseaccent"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 pl-1 md:flex">
                <Link to="/login" className="btn-secondary rounded-full py-2 text-xs">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary rounded-full py-2 text-xs">
                  Sign Up
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-full p-2 text-taupe hover:bg-wheat/40 dark:text-sand dark:hover:bg-espresso md:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-b border-sand/60 bg-white px-4 py-4 shadow-lg dark:border-taupe/40 dark:bg-espresso md:hidden">
          <form onSubmit={handleSearch} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe/70" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="input-field pl-10"
              />
            </div>
          </form>

          <div className="flex flex-col gap-1.5">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-espresso hover:bg-wheat/40 dark:text-cream dark:hover:bg-night/60"
            >
              Home
            </Link>
            <Link
              to="/products"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-espresso hover:bg-wheat/40 dark:text-cream dark:hover:bg-night/60"
            >
              Shop All Products
            </Link>
            <Link
              to="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-espresso hover:bg-wheat/40 dark:text-cream dark:hover:bg-night/60"
            >
              Shopping Bag ({cart.itemCount})
            </Link>
            {isAuthenticated ? (
              <>
                <Link
                  to="/orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-espresso hover:bg-wheat/40 dark:text-cream dark:hover:bg-night/60"
                >
                  <Package className="h-4 w-4" />
                  My Orders
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-espresso hover:bg-wheat/40 dark:text-cream dark:hover:bg-night/60"
                >
                  <User className="h-4 w-4" />
                  Profile &amp; Addresses
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl bg-wheat/70 px-3 py-2 text-sm font-semibold text-espresso dark:bg-roseaccent/25 dark:text-wheat"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Portal
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#a14147] hover:bg-roseaccent/15 dark:text-roseaccent"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-secondary text-center"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-primary text-center"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
