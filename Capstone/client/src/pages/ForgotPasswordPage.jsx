import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoToken, setDemoToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(email);
      toast.success(res.message);
      if (res.demoResetToken) {
        setDemoToken(res.demoResetToken);
        setToken(res.demoResetToken);
      }
      setStep('reset');
    } catch (err) {
      toast.error(err.message || 'Could not process request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await authService.resetPassword({ token, newPassword });
      toast.success(res.message);
      navigate('/login');
    } catch (err) {
      toast.error(err.message || 'Reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="card w-full p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-wheat/55 text-espresso dark:bg-wheat/15 dark:text-wheat">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-espresso dark:text-cream">
          Reset Password
        </h1>
        <p className="mt-1 text-sm text-taupe dark:text-sand/75">
          {step === 'request'
            ? 'Enter your account email to generate a password reset token.'
            : 'Enter your reset token and choose a new password.'}
        </p>

        {step === 'request' ? (
          <form onSubmit={handleRequestToken} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@velora.shop"
                className="input-field mt-1.5"
                required
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Generating...' : 'Send Reset Token'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            {demoToken && (
              <div className="rounded-xl border border-sand/80 bg-wheat/45 p-3 text-xs text-espresso dark:border-wheat/30 dark:bg-wheat/10 dark:text-wheat">
                <strong>Demo Reset Token:</strong> <code className="break-all">{demoToken}</code>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                Reset Token
              </label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="input-field mt-1.5"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-taupe dark:text-sand/75">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="input-field mt-1.5"
                required
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-taupe dark:text-sand/75">
          Remembered your password?{' '}
          <Link
            to="/login"
            className="font-semibold text-espresso hover:text-roseaccent dark:text-cream dark:hover:text-wheat"
          >
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
