import { Link } from 'react-router-dom';
import { Store, ShieldCheck, Truck, IndianRupee } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-taupe/40 bg-espresso text-sand">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-roseaccent text-night">
                <Store className="h-4 w-4" />
              </span>
              <div>
                <span className="block font-display text-lg font-extrabold leading-none text-cream">
                  VELORA
                </span>
                <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-wheat/80">
                  Studio India
                </span>
              </div>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-sand/85">
              Curated acoustics, organic Indian textiles, ceramics, and everyday carry gear crafted
              for modern living across India.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-xs text-wheat">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-taupe/60 bg-night/60 px-3 py-1">
                <Truck className="h-3.5 w-3.5 text-tea" />
                Pan-India Shipping
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-taupe/60 bg-night/60 px-3 py-1">
                <IndianRupee className="h-3.5 w-3.5 text-wheat" />
                UPI &amp; COD Ready
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-taupe/60 bg-night/60 px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5 text-roseaccent" />
                18% GST Invoicing
              </span>
            </div>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-wheat">Collections</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-sand/85">
              <li>
                <Link to="/products" className="transition hover:text-tea">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/products?category=audio-tech" className="transition hover:text-tea">
                  Audio &amp; Tech
                </Link>
              </li>
              <li>
                <Link to="/products?category=apparel" className="transition hover:text-tea">
                  Apparel
                </Link>
              </li>
              <li>
                <Link to="/products?category=home-living" className="transition hover:text-tea">
                  Home &amp; Living
                </Link>
              </li>
              <li>
                <Link to="/products?category=workspace" className="transition hover:text-tea">
                  Workspace
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-wheat">Shopping</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-sand/85">
              <li>
                <Link to="/products?featured=true" className="transition hover:text-tea">
                  Featured Drops
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition hover:text-tea">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="transition hover:text-tea">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="transition hover:text-tea">
                  Checkout
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-wheat">Account</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-sand/85">
              <li>
                <Link to="/orders" className="transition hover:text-tea">
                  Order History &amp; Tracking
                </Link>
              </li>
              <li>
                <Link to="/profile" className="transition hover:text-tea">
                  Profile &amp; Saved Addresses
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-tea">
                  Customer / Admin Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-taupe/50 pt-6 text-xs text-sand/70 sm:flex-row">
          <p>
            © {new Date().getFullYear()} Velora Studio India. Sandbox Demo Application — No real
            payments processed.
          </p>
          <p className="text-tea/90">Free shipping across India on orders over ₹1,999</p>
        </div>
      </div>
    </footer>
  );
}
