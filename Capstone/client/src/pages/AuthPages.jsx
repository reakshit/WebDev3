import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, ShieldCheck, Zap } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { WORKSPACE_ROLES } from '../utils/constants';

function AuthShell({ title, subtitle, children, footer }) {
  const navigate = useNavigate();
  const { loginAsDemo } = useWorkspace();

  const handleDemo = (roleId) => {
    loginAsDemo(roleId);
    navigate('/app/overview');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-base text-ink">
      {/* Left Brand Showcase — Dark Slate Grey */}
      <div
        className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden noise border-r"
        style={{
          background: 'var(--sidebar-bg)',
          color: 'var(--sidebar-text)',
          borderColor: 'var(--sidebar-border)',
        }}
      >
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Zap className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight" style={{ color: 'var(--sidebar-text)' }}>
              SprintForge
            </span>
          </Link>

          <div className="mt-10 h-1 w-14 rounded-full" style={{ background: '#cc998d' }} />

          <h2 className="mt-6 text-3xl font-bold leading-tight" style={{ color: 'var(--sidebar-text)' }}>
            Manage engineering sprints, capacity, and team velocity in one workspace.
          </h2>
          <p className="mt-4 text-sm max-w-md leading-relaxed" style={{ color: 'var(--sidebar-muted)' }}>
            Built with multi-project boards, carryover sprint lifecycles, live SVG burndown charts,
            and role-based access control ready to connect to your Express &amp; MongoDB backend.
          </p>
        </div>

        <div
          className="relative z-10 rounded-2xl p-5 space-y-3"
          style={{
            border: '1px solid var(--sidebar-border)',
            background: 'rgba(22, 30, 27, 0.28)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: '#cc998d' }}>
            <ShieldCheck className="h-4 w-4" />
            Instant 1-Click RBAC Demo Logins
          </div>
          <p className="text-xs" style={{ color: 'var(--sidebar-muted)' }}>
            Explore the workspace immediately from any team role perspective:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {WORKSPACE_ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleDemo(r.id)}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors"
                style={{
                  border: '1px solid var(--sidebar-border)',
                  background: 'rgba(236, 235, 228, 0.06)',
                  color: 'var(--sidebar-text)',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#cc998d'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--sidebar-border)'; }}
              >
                <span className="font-semibold">{r.label}</span>
                <ArrowRight className="h-3.5 w-3.5" style={{ color: '#cc998d' }} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 bg-base">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="lg:hidden inline-flex items-center gap-2 mb-8">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Zap className="h-4 w-4" />
            </span>
            <span className="text-base font-bold text-ink">SprintForge</span>
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-ink">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>

          <div className="mt-8">{children}</div>

          {/* Mobile Demo Shortcut */}
          <div className="mt-6 lg:hidden sf-card p-3.5">
            <p className="text-xs font-semibold text-ink mb-2">
              Quick Demo Access
            </p>
            <div className="grid grid-cols-2 gap-2">
              {WORKSPACE_ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleDemo(r.id)}
                  className="btn-ghost px-2.5 py-1.5 text-xs"
                >
                  Demo as {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-ink-muted">
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useWorkspace();
  const [email, setEmail] = useState('aarav@novastack.dev');
  const [password, setPassword] = useState('demo1234');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 4) {
      setError('Enter a valid email and a password of at least 4 characters.');
      return;
    }
    login({ email, password });
    navigate('/app/overview');
  };

  return (
    <AuthShell
      title="Sign in to your workspace"
      subtitle="Access NovaStack Labs or test any RBAC role immediately"
      footer={
        <>
          Need a new workspace?{' '}
          <Link to="/register" className="font-semibold text-accent hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border sf-badge-crimson px-3.5 py-2.5 text-xs font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Work Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="sf-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 pr-10 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPass((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors"
              aria-label="Toggle password visibility"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn-accent w-full py-2.5 text-sm shadow-sm"
        >
          Sign In
        </button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useWorkspace();
  const [name, setName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    register({ name, email, password, workspaceName });
    navigate('/app/overview');
  };

  return (
    <AuthShell
      title="Create your SprintForge workspace"
      subtitle="Set up your team workspace as Admin and start tracking sprints"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-accent hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border sf-badge-crimson px-3.5 py-2.5 text-xs font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rivera"
            className="sf-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Workspace / Organization Name
          </label>
          <input
            type="text"
            required
            value={workspaceName}
            onChange={(e) => setWorkspaceName(e.target.value)}
            placeholder="Acme Engineering"
            className="sf-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Work Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@acme.dev"
            className="sf-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="sf-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          className="btn-accent w-full py-2.5 text-sm shadow-sm"
        >
          Create Workspace
        </button>
      </form>
    </AuthShell>
  );
}
