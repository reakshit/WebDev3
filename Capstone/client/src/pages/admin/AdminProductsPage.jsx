import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { productService } from '../../services/productService';
import { adminService } from '../../services/adminService';
import { useDebounce } from '../../hooks/useDebounce';
import AdminLayout from '../../components/AdminLayout';
import LoadingState from '../../components/LoadingState';
import ConfirmModal from '../../components/ConfirmModal';
import { formatCurrency, FALLBACK_IMAGE } from '../../utils/formatters';

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await productService.getProducts({
        search: debouncedSearch,
        status: statusFilter,
        limit: 50,
      });
      setProducts(res.products || []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [debouncedSearch, statusFilter]);

  const handleDelete = async () => {
    if (!productToDelete) return;
    setDeleting(true);
    try {
      await adminService.deleteProduct(productToDelete._id);
      toast.success('Product deleted.');
      await loadProducts();
    } catch (err) {
      toast.error(err.message || 'Could not delete product.');
    } finally {
      setDeleting(false);
      setProductToDelete(null);
    }
  };

  return (
    <AdminLayout
      title="Products & Inventory"
      subtitle="Add new products, update pricing and stock levels, or manage visibility."
      actions={
        <Link to="/admin/products/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          New Product
        </Link>
      }
    >
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe dark:text-sand/65" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-auto"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {loading ? (
          <LoadingState message="Loading products..." />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-sand/50 text-xs font-bold uppercase tracking-wider text-taupe/80 dark:border-taupe/35 dark:text-sand/60">
                  <th className="py-3 pr-4">Product</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Price</th>
                  <th className="py-3 pr-4">Stock</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/35 dark:divide-taupe/25">
                {products.map((prod) => (
                  <tr key={prod._id} className="hover:bg-wheat/20 dark:hover:bg-night/40">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.images?.[0] || FALLBACK_IMAGE}
                          alt={prod.name}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMAGE;
                          }}
                          className="h-11 w-11 rounded-lg bg-wheat/30 object-cover dark:bg-night/60"
                        />
                        <div>
                          <p className="font-bold text-espresso dark:text-cream">{prod.name}</p>
                          <p className="text-xs text-taupe dark:text-sand/75">{prod.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-taupe dark:text-sand/80">
                      {prod.categoryId?.name || '—'}
                    </td>
                    <td className="price-tabular py-3 pr-4 font-semibold text-espresso dark:text-cream">
                      {formatCurrency(prod.price)}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          prod.stock === 0
                            ? 'bg-roseaccent/20 text-[#7c2e33] dark:bg-roseaccent/20 dark:text-roseaccent'
                            : prod.stock <= 5
                            ? 'bg-wheat text-espresso dark:bg-wheat/20 dark:text-wheat'
                            : 'bg-tea/80 text-espresso dark:bg-tea/20 dark:text-tea'
                        }`}
                      >
                        {prod.stock}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-wheat/45 px-2.5 py-0.5 text-xs font-semibold capitalize text-espresso dark:bg-night/70 dark:text-sand">
                        {prod.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/admin/products/${prod._id}/edit`}
                          className="rounded-lg p-2 text-taupe hover:bg-wheat/50 hover:text-espresso dark:text-sand dark:hover:bg-night dark:hover:text-cream"
                          title="Edit product"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setProductToDelete(prod)}
                          className="rounded-lg p-2 text-taupe hover:bg-roseaccent/15 hover:text-[#7c2e33] dark:hover:bg-roseaccent/20 dark:hover:text-roseaccent"
                          title="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(productToDelete)}
        title="Delete product?"
        message={`Permanently delete "${productToDelete?.name}" and its reviews? This cannot be undone.`}
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setProductToDelete(null)}
      />
    </AdminLayout>
  );
}
