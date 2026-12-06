import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { productService } from '../../services/productService';
import { adminService } from '../../services/adminService';
import AdminLayout from '../../components/AdminLayout';
import LoadingState from '../../components/LoadingState';

export default function AdminProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    brand: 'Velora Studio',
    description: '',
    price: '',
    compareAtPrice: '',
    categoryId: '',
    stock: '10',
    status: 'active',
    featured: false,
    images: [''],
    variants: [{ size: 'Standard', color: 'Black', sku: '', stock: 10 }],
  });

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const catRes = await productService.getCategories();
        const cats = catRes.categories || [];
        if (!active) return;
        setCategories(cats);

        if (isEditing) {
          const prodRes = await productService.getProductById(id);
          const p = prodRes.product;
          setForm({
            name: p.name,
            brand: p.brand || 'Velora Studio',
            description: p.description,
            price: String(p.price),
            compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
            categoryId: p.categoryId?._id || p.categoryId,
            stock: String(p.stock),
            status: p.status,
            featured: Boolean(p.featured),
            images: p.images?.length ? p.images : [''],
            variants: p.variants?.length ? p.variants : [],
          });
        } else if (cats.length > 0) {
          setForm((prev) => ({ ...prev, categoryId: cats[0]._id }));
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load form data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  const handleImageChange = (index, value) => {
    const next = [...form.images];
    next[index] = value;
    setForm({ ...form, images: next });
  };

  const handleVariantChange = (index, field, value) => {
    const next = [...form.variants];
    next[index] = { ...next[index], [field]: value };
    setForm({ ...form, variants: next });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedImages = form.images.map((u) => u.trim()).filter(Boolean);
    if (cleanedImages.length === 0) {
      toast.error('Please provide at least one valid image URL.');
      return;
    }

    const payload = {
      name: form.name,
      brand: form.brand,
      description: form.description,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
      categoryId: form.categoryId,
      stock: Number(form.stock),
      status: form.status,
      featured: form.featured,
      images: cleanedImages,
      variants: form.variants.filter((v) => v.size.trim() || v.color.trim()),
    };

    setSaving(true);
    try {
      if (isEditing) {
        await adminService.updateProduct(id, payload);
        toast.success('Product updated successfully.');
      } else {
        await adminService.createProduct(payload);
        toast.success('Product created successfully.');
      }
      navigate('/admin/products');
    } catch (err) {
      toast.error(err.message || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title={isEditing ? 'Edit Product' : 'Add New Product'}
      subtitle="Configure product details, pricing, stock, images, and variants."
      actions={
        <Link to="/admin/products" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to Products
        </Link>
      }
    >
      {loading ? (
        <LoadingState message="Loading product form..." />
      ) : (
        <form onSubmit={handleSubmit} className="card space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Product Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field mt-1"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Brand
              </label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Category
              </label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="input-field mt-1"
                required
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Visibility Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-field mt-1"
              >
                <option value="active">Active (Visible in Storefront)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Price (INR ₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="input-field mt-1"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Compare-at Price (Optional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.compareAtPrice}
                onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Stock Quantity
              </label>
              <input
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="input-field mt-1"
                required
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-espresso dark:text-cream">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="h-4 w-4 rounded border-sand accent-taupe dark:border-taupe/50 dark:bg-night dark:accent-roseaccent"
                />
                Feature on Homepage
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Description
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field mt-1"
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Product Image URLs
              </label>
              <button
                type="button"
                onClick={() => setForm({ ...form, images: [...form.images, ''] })}
                className="inline-flex items-center gap-1 text-xs font-semibold text-roseaccent hover:text-espresso dark:text-wheat dark:hover:text-tea"
              >
                <Plus className="h-3.5 w-3.5" /> Add Image
              </button>
            </div>
            {form.images.map((url, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => handleImageChange(idx, e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="input-field"
                  required={idx === 0}
                />
                {form.images.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, images: form.images.filter((_, i) => i !== idx) })
                    }
                    className="rounded-xl border border-sand/60 px-3 text-roseaccent hover:bg-roseaccent/15 hover:text-[#7c2e33] dark:border-taupe/40 dark:hover:bg-roseaccent/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Variants (Size / Color)
              </label>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    variants: [...form.variants, { size: '', color: '', sku: '', stock: 5 }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-roseaccent hover:text-espresso dark:text-wheat dark:hover:text-tea"
              >
                <Plus className="h-3.5 w-3.5" /> Add Variant
              </button>
            </div>

            {form.variants.map((variant, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  placeholder="Size (e.g. M)"
                  value={variant.size}
                  onChange={(e) => handleVariantChange(idx, 'size', e.target.value)}
                  className="input-field"
                />
                <input
                  type="text"
                  placeholder="Color (e.g. Obsidian)"
                  value={variant.color}
                  onChange={(e) => handleVariantChange(idx, 'color', e.target.value)}
                  className="input-field"
                />
                <input
                  type="text"
                  placeholder="SKU"
                  value={variant.sku}
                  onChange={(e) => handleVariantChange(idx, 'sku', e.target.value)}
                  className="input-field"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value={variant.stock}
                    onChange={(e) => handleVariantChange(idx, 'stock', Number(e.target.value))}
                    className="input-field"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, variants: form.variants.filter((_, i) => i !== idx) })
                    }
                    className="rounded-xl border border-sand/60 px-3 text-roseaccent hover:bg-roseaccent/15 hover:text-[#7c2e33] dark:border-taupe/40 dark:hover:bg-roseaccent/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 border-t border-sand/50 pt-4 dark:border-taupe/35">
            <Link to="/admin/products" className="btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      )}
    </AdminLayout>
  );
}
