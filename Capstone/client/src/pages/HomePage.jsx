import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  CreditCard,
  Sparkles,
  IndianRupee,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import { productService } from '../services/productService';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/LoadingState';
import { formatCurrency, FALLBACK_IMAGE } from '../utils/formatters';

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadHome = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [catRes, prodRes] = await Promise.all([
        productService.getCategories(),
        productService.getProducts({ featured: 'true', limit: 8 }),
      ]);
      setCategories(catRes.categories || []);
      setFeaturedProducts(prodRes.products || []);
    } catch (err) {
      setLoadError(err.message || 'Unable to load storefront products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const heroSpotlight = featuredProducts.slice(0, 2);

  return (
    <div className="animate-fade-in space-y-20 pb-8">
      <section className="relative overflow-hidden border-b border-sand/50 bg-gradient-to-b from-wheat/35 via-cream to-cream text-espresso transition-colors duration-200 dark:border-taupe/35 dark:from-[#261d1e] dark:via-night dark:to-night dark:text-cream">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(203,133,137,0.22),_transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top_right,_rgba(221,232,185,0.16),_transparent_55%)]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-sand bg-tea/65 px-4 py-1.5 text-xs font-semibold tracking-wide text-espresso dark:border-tea/30 dark:bg-tea/15 dark:text-tea">
              <Sparkles className="h-3.5 w-3.5" />
              Curated Living • 24 Studio Essentials
            </span>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.06] tracking-tight text-espresso dark:text-cream sm:text-5xl lg:text-[3.5rem]">
              Thoughtful design for work, travel, and home.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-taupe dark:text-sand/85 sm:text-lg">
              Explore precision desk electronics, Indian organic cotton essentials, handcrafted
              ceramics, and monsoon-ready carry gear—priced transparently in INR with GST invoicing.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-taupe px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-espresso dark:bg-roseaccent dark:text-night dark:shadow-lg dark:shadow-roseaccent/20 dark:hover:bg-sand"
              >
                Explore All Products
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/products?category=audio-tech"
                className="inline-flex items-center gap-2 rounded-xl border border-sand bg-white px-6 py-3.5 text-sm font-semibold text-espresso shadow-sm transition hover:bg-wheat/35 dark:border-taupe/50 dark:bg-[#2b2223]/90 dark:text-cream dark:hover:border-sand/60 dark:hover:bg-[#352a2b]"
              >
                Shop Audio &amp; Tech
              </Link>
            </div>

            {categories.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/products?category=${cat.slug}`}
                    className="rounded-full border border-sand/80 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-espresso/85 backdrop-blur-sm transition hover:border-taupe hover:bg-taupe hover:text-white dark:border-taupe/40 dark:bg-[#2b2223]/80 dark:text-sand dark:hover:border-roseaccent dark:hover:bg-roseaccent dark:hover:text-night"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-sand/50 pt-6 dark:border-taupe/35">
              <div>
                <p className="text-2xl font-extrabold text-espresso dark:text-cream">24+</p>
                <p className="mt-0.5 text-xs text-taupe dark:text-sand/75">
                  Curated Studio Items
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-espresso dark:text-cream">₹1,999</p>
                <p className="mt-0.5 text-xs text-taupe dark:text-sand/75">
                  Free India Delivery
                </p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-espresso dark:text-cream">UPI / COD</p>
                <p className="mt-0.5 text-xs text-taupe dark:text-sand/75">
                  Flexible Checkout
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            <div className="space-y-4">
              {loading || !heroSpotlight[0] ? (
                <div className="aspect-square w-full animate-pulse rounded-2xl border border-sand/50 bg-wheat/40 dark:border-taupe/35 dark:bg-[#2b2223]" />
              ) : (
                <Link
                  to={`/products/${heroSpotlight[0]._id}`}
                  className="group relative block overflow-hidden rounded-2xl border border-sand/60 bg-wheat/20 shadow-sm dark:border-taupe/40 dark:bg-[#2b2223]"
                >
                  <img
                    src={heroSpotlight[0].images?.[0] || FALLBACK_IMAGE}
                    alt={heroSpotlight[0].name}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-espresso/95 via-espresso/50 to-transparent p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-tea">
                      Bestseller
                    </p>
                    <p className="line-clamp-1 text-sm font-bold text-white">
                      {heroSpotlight[0].name}
                    </p>
                    <p className="price-tabular text-xs font-semibold text-wheat">
                      {formatCurrency(heroSpotlight[0].price)}
                    </p>
                  </div>
                </Link>
              )}

              <div className="rounded-2xl border border-sand/60 bg-white p-5 shadow-sm dark:border-taupe/40 dark:bg-[#2b2223]/90">
                <p className="text-xs font-bold uppercase tracking-wider text-roseaccent dark:text-wheat">
                  Pan-India Express
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-taupe dark:text-sand/85">
                  Complimentary shipping across India on every order above ₹1,999.
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-8">
              <div className="rounded-2xl border border-sand/70 bg-gradient-to-br from-wheat/45 via-cream to-tea/30 p-5 shadow-sm dark:border-taupe/40 dark:from-roseaccent/15 dark:via-[#2b2223] dark:to-night">
                <p className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-tea">
                  Crafted for India
                </p>
                <p className="mt-1 text-sm leading-relaxed text-espresso/85 dark:text-cream/90">
                  Transparent INR pricing, 18% GST invoicing, and seamless UPI or COD checkout.
                </p>
                <Link
                  to="/products?featured=true"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-roseaccent hover:text-espresso dark:text-sand dark:hover:text-wheat"
                >
                  Shop Featured Drops <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {loading || !heroSpotlight[1] ? (
                <div className="aspect-square w-full animate-pulse rounded-2xl border border-sand/50 bg-wheat/40 dark:border-taupe/35 dark:bg-[#2b2223]" />
              ) : (
                <Link
                  to={`/products/${heroSpotlight[1]._id}`}
                  className="group relative block overflow-hidden rounded-2xl border border-sand/60 bg-wheat/20 shadow-sm dark:border-taupe/40 dark:bg-[#2b2223]"
                >
                  <img
                    src={heroSpotlight[1].images?.[0] || FALLBACK_IMAGE}
                    alt={heroSpotlight[1].name}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-espresso/95 via-espresso/50 to-transparent p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-tea">
                      Editor&apos;s Pick
                    </p>
                    <p className="line-clamp-1 text-sm font-bold text-white">
                      {heroSpotlight[1].name}
                    </p>
                    <p className="price-tabular text-xs font-semibold text-wheat">
                      {formatCurrency(heroSpotlight[1].price)}
                    </p>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {loadError && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-roseaccent/60 bg-roseaccent/15 px-5 py-4 text-sm text-[#7c2e33] dark:border-roseaccent/40 dark:bg-roseaccent/15 dark:text-roseaccent">
            <span>{loadError}</span>
            <button type="button" onClick={loadHome} className="btn-secondary py-1.5 text-xs">
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      )}

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Truck,
              color: 'bg-wheat/60 text-espresso dark:bg-wheat/15 dark:text-wheat',
              title: 'Live Order Tracking',
              desc: 'Follow fulfillment from Placed and Confirmed to Delivered.',
            },
            {
              icon: CreditCard,
              color: 'bg-tea/80 text-espresso dark:bg-tea/15 dark:text-tea',
              title: 'UPI & RuPay Simulator',
              desc: 'Test GPay/PhonePe, Card, or Cash on Delivery flows safely.',
            },
            {
              icon: IndianRupee,
              color: 'bg-sand/50 text-espresso dark:bg-sand/15 dark:text-sand',
              title: '18% GST Transparency',
              desc: 'Automatic itemized GST and shipping fee calculation.',
            },
            {
              icon: ShieldCheck,
              color: 'bg-roseaccent/25 text-[#7c2e33] dark:bg-roseaccent/20 dark:text-roseaccent',
              title: 'Admin Inventory Suite',
              desc: 'Manage stock alerts, orders, categories, and customer access.',
            },
          ].map((perk) => {
            const Icon = perk.icon;
            return (
              <div key={perk.title} className="card flex items-start gap-3.5 p-5">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${perk.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-espresso dark:text-cream">{perk.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-taupe dark:text-sand/75">
                    {perk.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-roseaccent dark:text-wheat">
              Departments
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-espresso dark:text-cream sm:text-3xl">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {loading
            ? Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-[4/5] animate-pulse rounded-2xl border border-sand/50 bg-wheat/40 dark:border-taupe/35 dark:bg-[#2b2223]"
                />
              ))
            : categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/products?category=${cat.slug}`}
                  className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-sand/60 bg-espresso shadow-sm dark:border-taupe/40"
                >
                  <img
                    src={cat.image || FALLBACK_IMAGE}
                    alt={cat.name}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="h-full w-full object-cover opacity-85 transition duration-500 group-hover:scale-105 group-hover:opacity-75"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso/95 via-espresso/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-sm">
                      {cat.productCount || 0} items
                    </span>
                    <h3 className="mt-2 text-base font-bold text-white">{cat.name}</h3>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-wheat/90">
                      {cat.description}
                    </p>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-roseaccent dark:text-wheat">
              Curated Picks
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-espresso dark:text-cream sm:text-3xl">
              Featured Arrivals
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
          >
            Browse 24+ items <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6">
          {loading ? (
            <ProductGridSkeleton count={8} columns="sm:grid-cols-2 lg:grid-cols-4" />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-sand/60 bg-white shadow-sm dark:border-taupe/40 dark:bg-[#2b2223]">
          <div className="grid items-center lg:grid-cols-2">
            <div className="p-8 sm:p-12">
              <span className="inline-flex items-center rounded-full bg-tea/75 px-3 py-1 text-xs font-bold text-espresso dark:bg-tea/15 dark:text-tea">
                Studio Workspace Edit
              </span>
              <h2 className="mt-4 text-2xl font-extrabold text-espresso dark:text-cream sm:text-3xl">
                Build a calmer, sharper desk setup.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-taupe dark:text-sand/80">
                Pair CNC-anodized aluminium laptop stands, walnut monitor shelves, and acoustic desk
                mats with wireless mechanical keyboards for effortless daily focus.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/products?category=workspace" className="btn-primary">
                  Shop Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/products?category=home-living" className="btn-secondary">
                  Explore Home &amp; Living
                </Link>
              </div>
            </div>
            <div className="h-64 w-full overflow-hidden bg-wheat/30 dark:bg-night sm:h-80 lg:h-full">
              <img
                src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80"
                alt="Minimalist workspace desk setup"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMAGE;
                }}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
