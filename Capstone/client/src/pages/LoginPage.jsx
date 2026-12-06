import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, ShieldCheck, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === 'admin' && from === '/') {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'admin') {
      setEmail('admin@velora.shop');
      setPassword('Admin@123');
    } else {
      setEmail('customer@velora.shop');
      setPassword('Customer@123');
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="card w-full p-8">
        <h1 className="text-2xl font-extrabold text-espresso dark:text-cream">
          Sign In to Velora
        </h1>
        <p className="mt-1 text-sm text-taupe dark:text-sand/75">
          Access your saved cart, wishlist, order tracking, or admin store controls.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-roseaccent/60 bg-roseaccent/15 px-4 py-3 text-sm text-[#7c2e33] dark:border-roseaccent/40 dark:bg-roseaccent/20 dark:text-roseaccent">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field mt-1.5"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-roseaccent hover:text-espresso dark:text-wheat dark:hover:text-tea"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-field mt-1.5"
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <LogIn className="h-4 w-4" />
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-sand/60 bg-wheat/25 p-4 dark:border-taupe/40 dark:bg-night/60">
          <p className="text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
            Quick Demo Accounts
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('customer')}
              className="btn-secondary py-2 text-xs"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Customer Demo
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin')}
              className="btn-secondary py-2 text-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-roseaccent dark:text-wheat" />
              Admin Demo
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-taupe dark:text-sand/75">
          New to Velora?{' '}
          <Link
            to="/register"
            className="font-semibold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
