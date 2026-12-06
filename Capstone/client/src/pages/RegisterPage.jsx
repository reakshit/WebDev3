import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });
      toast.success('Account created! Welcome to Velora.');
      navigate('/products', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="card w-full p-8">
        <h1 className="text-2xl font-extrabold text-espresso dark:text-cream">
          Create Your Account
        </h1>
        <p className="mt-1 text-sm text-taupe dark:text-sand/75">
          Join Velora to save wishlists, manage addresses, and track orders.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-roseaccent/60 bg-roseaccent/15 px-4 py-3 text-sm text-[#7c2e33] dark:border-roseaccent/40 dark:bg-roseaccent/20 dark:text-roseaccent">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Full Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Jane Doe"
              className="input-field mt-1.5"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="jane@example.com"
              className="input-field mt-1.5"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Phone (Optional)
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="input-field mt-1.5"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Password
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min. 6 characters"
              className="input-field mt-1.5"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Confirm Password
            </label>
            <input
              type="password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              placeholder="Repeat password"
              className="input-field mt-1.5"
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-taupe dark:text-sand/75">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
