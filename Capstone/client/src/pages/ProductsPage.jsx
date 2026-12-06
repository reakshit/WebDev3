import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, PackageX, ChevronDown } from 'lucide-react';
import { productService } from '../services/productService';
import { useDebounce } from '../hooks/useDebounce';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 350);

  const urlSearch = searchParams.get('search') || '';
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const category = searchParams.get('category') || 'all';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const featured = searchParams.get('featured') === 'true';
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    productService
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      const next = new URLSearchParams(searchParams);
      if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim());
      else next.delete('search');
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
  }, [debouncedSearch, urlSearch, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      try {
        const res = await productService.getProducts({
          search: searchParams.get('search') || '',
          category: category !== 'all' ? category : undefined,
          sort,
          minPrice,
          maxPrice,
          inStock: inStock ? 'true' : undefined,
          featured: featured ? 'true' : undefined,
          page,
          limit: 9,
        });
        if (active) {
          setProducts(res.products || []);
          setPagination(res.pagination || { total: 0, page: 1, totalPages: 1 });
        }
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [searchParams, category, sort, minPrice, maxPrice, inStock, featured, page]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === false) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const activeCategoryName =
    categories.find((c) => c.slug === category)?.name || category;

  const activeChips = [];
  if (searchParams.get('search')) {
    activeChips.push({
      label: `Search: "${searchParams.get('search')}"`,
      clear: () => {
        setSearchInput('');
        updateFilter('search', '');
      },
    });
  }
  if (category !== 'all') {
    activeChips.push({
      label: `Category: ${activeCategoryName}`,
      clear: () => updateFilter('category', 'all'),
    });
  }
  if (minPrice) {
    activeChips.push({
      label: `Min ₹${minPrice}`,
      clear: () => updateFilter('minPrice', ''),
    });
  }
  if (maxPrice) {
    activeChips.push({
      label: `Max ₹${maxPrice}`,
      clear: () => updateFilter('maxPrice', ''),
    });
  }
  if (inStock) {
    activeChips.push({
      label: 'In Stock Only',
      clear: () => updateFilter('inStock', false),
    });
  }
  if (featured) {
    activeChips.push({
      label: 'Featured Only',
      clear: () => updateFilter('featured', false),
    });
  }

  const FilterPanel = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-espresso dark:text-cream">
          <SlidersHorizontal className="h-4 w-4 text-roseaccent dark:text-wheat" />
          Refine Catalogue
        </h2>
        {(activeChips.length > 0 || sort !== 'newest') && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-roseaccent hover:text-espresso dark:text-wheat dark:hover:text-tea"
          >
            <X className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
          Department
        </h3>
        <div className="mt-2.5 space-y-1">
          <button
            type="button"
            onClick={() => updateFilter('category', 'all')}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
              category === 'all'
                ? 'bg-taupe font-semibold text-white dark:bg-roseaccent dark:text-night'
                : 'text-espresso/85 hover:bg-wheat/35 dark:text-cream/85 dark:hover:bg-[#352a2b]'
            }`}
          >
            <span>All Departments</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateFilter('category', cat.slug)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                category === cat.slug
                  ? 'bg-taupe font-semibold text-white dark:bg-roseaccent dark:text-night'
                  : 'text-espresso/85 hover:bg-wheat/35 dark:text-cream/85 dark:hover:bg-[#352a2b]'
              }`}
            >
              <span>{cat.name}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  category === cat.slug
                    ? 'bg-white/20 text-white dark:bg-night/20 dark:text-night'
                    : 'bg-wheat/50 text-taupe dark:bg-night/60 dark:text-sand/80'
                }`}
              >
                {cat.productCount || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
          Price Range (INR ₹)
        </h3>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => updateFilter('minPrice', e.target.value)}
            className="input-field py-2 text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => updateFilter('maxPrice', e.target.value)}
            className="input-field py-2 text-xs"
          />
        </div>
      </div>

      <div className="space-y-2.5 border-t border-sand/50 pt-4 dark:border-taupe/35">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-espresso/85 dark:text-cream/85">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateFilter('inStock', e.target.checked)}
            className="h-4 w-4 rounded border-sand accent-taupe focus:ring-taupe dark:border-taupe/50 dark:bg-night dark:accent-roseaccent"
          />
          In stock only
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-espresso/85 dark:text-cream/85">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => updateFilter('featured', e.target.checked)}
            className="h-4 w-4 rounded border-sand accent-taupe focus:ring-taupe dark:border-taupe/50 dark:bg-night dark:accent-roseaccent"
          />
          Featured items only
        </label>
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-sand/50 pb-6 dark:border-taupe/35 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-roseaccent dark:text-wheat">
            Velora Collection
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-espresso dark:text-cream">
            Product Catalogue
          </h1>
          <p className="mt-1 text-sm text-taupe dark:text-sand/75">
            Showing {products.length} of {pagination.total} curated product
            {pagination.total === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe dark:text-sand/65" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products or brands..."
              className="input-field pl-10"
            />
          </div>

          <div className="relative">
            <select
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="input-field w-auto appearance-none pr-10"
              aria-label="Sort products"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe dark:text-sand/65" />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="btn-secondary lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>
      </div>

      {categories.length > 0 && (
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => updateFilter('category', 'all')}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              category === 'all'
                ? 'bg-taupe text-white shadow-sm dark:bg-roseaccent dark:text-night'
                : 'border border-sand/70 bg-white text-espresso/85 hover:bg-wheat/35 dark:border-taupe/40 dark:bg-[#2b2223] dark:text-sand dark:hover:bg-[#352a2b]'
            }`}
          >
            All Departments
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateFilter('category', cat.slug)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                category === cat.slug
                  ? 'bg-taupe text-white shadow-sm dark:bg-roseaccent dark:text-night'
                  : 'border border-sand/70 bg-white text-espresso/85 hover:bg-wheat/35 dark:border-taupe/40 dark:bg-[#2b2223] dark:text-sand dark:hover:bg-[#352a2b]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-taupe dark:text-sand/75">Active:</span>
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.clear}
              className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3 py-1 text-xs font-semibold text-espresso transition hover:border-roseaccent hover:bg-roseaccent/15 hover:text-[#7c2e33] dark:border-taupe/50 dark:bg-[#2b2223] dark:text-cream dark:hover:border-roseaccent dark:hover:bg-roseaccent/20 dark:hover:text-roseaccent"
            >
              {chip.label}
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}

      <div className="mt-7 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-28 p-5">
            <FilterPanel />
          </div>
        </aside>

        <div>
          {loading ? (
            <ProductGridSkeleton count={9} />
          ) : products.length === 0 ? (
            <EmptyState
              icon={PackageX}
              title="No matching products"
              description="Try clearing a filter or searching with another keyword."
              actionLabel="Reset Filters"
              onAction={resetAllFilters}
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateFilter('page', page - 1)}
                    className="btn-secondary py-2 text-xs"
                  >
                    Previous
                  </button>

                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => updateFilter('page', num)}
                      className={`h-9 min-w-[36px] rounded-xl px-3 text-xs font-bold transition ${
                        num === pagination.page
                          ? 'bg-taupe text-white shadow-sm dark:bg-roseaccent dark:text-night'
                          : 'border border-sand/70 bg-white text-espresso/85 hover:bg-wheat/35 dark:border-taupe/40 dark:bg-[#2b2223] dark:text-sand dark:hover:bg-[#352a2b]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => updateFilter('page', page + 1)}
                    className="btn-secondary py-2 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div
            className="fixed inset-0 bg-espresso/55 backdrop-blur-sm"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="animate-slide-in-right relative z-10 h-full w-80 max-w-full overflow-y-auto bg-cream p-6 shadow-2xl dark:bg-night">
            <div className="mb-4 flex items-center justify-between border-b border-sand/50 pb-3 dark:border-taupe/35">
              <span className="text-sm font-bold text-espresso dark:text-cream">
                Filter Products
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-taupe hover:bg-wheat/40 dark:text-sand dark:hover:bg-[#2b2223]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <FilterPanel />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="btn-primary mt-6 w-full"
            >
              Show {pagination.total} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
