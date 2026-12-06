import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { productService } from '../../services/productService';
import { adminService } from '../../services/adminService';
import AdminLayout from '../../components/AdminLayout';
import LoadingState from '../../components/LoadingState';
import ConfirmModal from '../../components/ConfirmModal';

const EMPTY_FORM = { name: '', description: '', image: '' };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [catToDelete, setCatToDelete] = useState(null);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await productService.getCategories();
      setCategories(res.categories || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await adminService.updateCategory(editingId, form);
        toast.success('Category updated.');
      } else {
        await adminService.createCategory(form);
        toast.success('Category created.');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadCategories();
    } catch (err) {
      toast.error(err.message || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (cat) => {
    setEditingId(cat._id);
    setForm({ name: cat.name, description: cat.description || '', image: cat.image || '' });
  };

  const handleDelete = async () => {
    if (!catToDelete) return;
    try {
      await adminService.deleteCategory(catToDelete._id);
      toast.success('Category deleted.');
      await loadCategories();
    } catch (err) {
      toast.error(err.message || 'Could not delete category.');
    } finally {
      setCatToDelete(null);
    }
  };

  return (
    <AdminLayout
      title="Category Management"
      subtitle="Organize your storefront catalogue into clean browsable departments."
    >
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <form onSubmit={handleSubmit} className="card h-fit space-y-4 p-5">
          <h2 className="text-base font-bold text-espresso dark:text-cream">
            {editingId ? 'Edit Category' : 'New Category'}
          </h2>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Lighting"
              className="input-field mt-1"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short summary for category cards..."
              className="input-field mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Image URL
            </label>
            <input
              type="url"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              placeholder="https://..."
              className="input-field mt-1"
            />
          </div>

          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              <Plus className="h-4 w-4" />
              {saving ? 'Saving...' : editingId ? 'Update' : 'Create'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="card p-5">
          {loading ? (
            <LoadingState message="Loading categories..." />
          ) : (
            <div className="divide-y divide-sand/35 dark:divide-taupe/25">
              {categories.map((cat) => (
                <div key={cat._id} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-espresso dark:text-cream">{cat.name}</span>
                      <span className="rounded-full bg-wheat/55 px-2 py-0.5 text-xs font-medium text-espresso dark:bg-night/70 dark:text-sand">
                        {cat.productCount || 0} products
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-taupe dark:text-sand/75">
                      {cat.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleEdit(cat)}
                      className="rounded-lg p-2 text-taupe hover:bg-wheat/50 hover:text-espresso dark:text-sand dark:hover:bg-night dark:hover:text-cream"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatToDelete(cat)}
                      className="rounded-lg p-2 text-taupe hover:bg-roseaccent/15 hover:text-[#7c2e33] dark:hover:bg-roseaccent/20 dark:hover:text-roseaccent"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(catToDelete)}
        title="Delete category?"
        message={`Delete "${catToDelete?.name}"? Categories with assigned products cannot be removed until reassigned.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setCatToDelete(null)}
      />
    </AdminLayout>
  );
}
