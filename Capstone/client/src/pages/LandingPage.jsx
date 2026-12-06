import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Command,
  FolderKanban,
  Layers,
  Moon,
  Shield,
  Sun,
  Zap,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useWorkspace } from '../context/WorkspaceContext';

/* ── Editorial Studio Ledger Palette ──────────────────────
   Soft Linen     #ecebe4  Canvas & light surfaces
   Rosy Taupe     #cc998d  Secondary accent & dark-mode CTA
   Crimson Violet #6a0136  Primary accent & active marks
   Dark Slate     #3a4e48  Deep anchor panels & primary ink tones
   Grey           #6a7b76  Hairline metadata & secondary tones
─────────────────────────────────────────────────────────── */

export function LandingPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, loginAsDemo } = useWorkspace();

  const handleLaunchDemo = () => {
    loginAsDemo('admin');
    navigate('/app/overview');
  };

  return (
    <div className="min-h-screen bg-base text-ink">

      {/* ── Navbar ───────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-30 border-b border-line backdrop-blur-md"
        style={{ background: 'var(--header-bg)' }}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
          <button type="button" className="flex items-center gap-2 group" onClick={() => navigate('/')}>
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg"
              style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Zap className="h-4 w-4" />
            </span>
            <span className="text-sm font-bold tracking-tight text-ink">SprintForge</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm text-ink-muted">
            <button type="button" onClick={() => navigate('/')} className="hover:text-ink transition-colors">
              Product
            </button>
            <button type="button" onClick={() => navigate('/app/analytics')} className="hover:text-ink transition-colors">
              Analytics
            </button>
            <button type="button" onClick={() => navigate('/app/team')} className="hover:text-ink transition-colors">
              Team & RBAC
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-line bg-surface p-2 text-ink-muted hover:text-ink transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => navigate('/app/overview')}
                className="btn-accent px-4 py-1.5 text-sm"
              >
                Open app →
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={handleLaunchDemo}
                  className="btn-accent px-4 py-1.5 text-sm"
                >
                  Try demo →
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="dot-grid relative border-b border-line">
        <div className="relative mx-auto max-w-6xl px-5 py-20 md:py-28 text-center">
          {/* Editorial pill */}
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1 text-xs font-medium text-ink-muted mb-7">
            <span className="h-1.5 w-1.5 rounded-full sf-dot-crimson" />
            Live interactive workspace — no sign up required
          </span>

          <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-[0.95] text-ink max-w-4xl mx-auto">
            Your team&apos;s<br />
            <span className="relative inline-block">
              <span className="relative z-10 text-accent">sprint command</span>
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 400 12" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M2 9 Q100 2 200 8 Q300 14 398 5" stroke="var(--accent-secondary)" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85" />
              </svg>
            </span>{' '}
            center.
          </h1>

          <p className="mt-8 text-lg md:text-xl text-ink-muted max-w-2xl mx-auto leading-relaxed font-light">
            Kanban boards, sprint planning, burndown charts, and team RBAC — structured like an engineering ledger
            you can actually use day-to-day.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleLaunchDemo}
              className="btn-accent group inline-flex items-center gap-2 px-6 py-3.5 text-sm shadow-sm"
            >
              Open live workspace
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="btn-ghost inline-flex items-center gap-2 px-6 py-3.5 text-sm"
            >
              Create a workspace
            </button>
          </div>

          <p className="mt-7 text-xs font-mono text-[var(--text-muted)]">
            Zero setup · Persists locally · Role-based sandbox · Backend API contract included
          </p>
        </div>

        {/* ── Architectural Workspace Preview ────────────────── */}
        <div className="relative mx-auto max-w-6xl px-5 pb-20">
          <div className="rounded-2xl border border-[var(--border-strong)] bg-surface shadow-xl overflow-hidden">
            {/* Editorial top frame instead of fake OS dots */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-subtle px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded text-[10px] font-black sf-proj-crimson">
                  SF
                </span>
                <span className="font-mono text-xs font-semibold text-ink">
                  sprintforge.app / board
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted">
                <span>42 pts committed</span>
                <span>·</span>
                <span className="font-semibold text-accent">9 days left</span>
              </div>
            </div>

            {/* Preview body */}
            <div className="p-4 sm:p-5 bg-base">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 px-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-ink">Sprint 13 · Scale & Insights</span>
                  <span className="rounded-md border sf-badge-slate px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    Active
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">WIP Guard Enabled</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    label: 'To Do',
                    dot: 'sf-dot-linen',
                    border: 'sf-border-l-linen',
                    count: 2,
                    items: [
                      { key: 'SF-107', title: 'Team capacity heatmap', pts: 3, tag: 'Frontend' },
                      { key: 'SF-108', title: 'Notification persistence', pts: 3, tag: 'Tech Debt' },
                    ],
                  },
                  {
                    label: 'In Progress',
                    dot: 'sf-dot-taupe',
                    border: 'sf-border-l-taupe',
                    count: 2,
                    items: [
                      { key: 'SF-105', title: '⌘K command palette', pts: 5, tag: 'Feature' },
                      { key: 'SF-106', title: 'Express API health probe', pts: 5, tag: 'API' },
                    ],
                  },
                  {
                    label: 'In Review',
                    dot: 'sf-dot-crimson',
                    border: 'sf-border-l-crimson',
                    count: 2,
                    items: [
                      { key: 'SF-103', title: 'Fix burndown calc on reopen', pts: 5, tag: 'Bug' },
                      { key: 'SF-104', title: 'Sprint complete modal', pts: 5, tag: 'Design' },
                    ],
                  },
                  {
                    label: 'Done',
                    dot: 'sf-dot-slate',
                    border: 'sf-border-l-slate',
                    count: 2,
                    items: [
                      { key: 'SF-101', title: 'RBAC route guards', pts: 8, tag: 'Auth & Security' },
                      { key: 'SF-102', title: 'Drag & drop Kanban WIP', pts: 8, tag: 'Core' },
                    ],
                  },
                ].map((col) => (
                  <div
                    key={col.label}
                    className="rounded-xl border border-line bg-subtle/60 p-2.5 space-y-2"
                  >
                    <div className="flex items-center gap-1.5 px-0.5 pb-1">
                      <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        {col.label}
                      </span>
                      <span className="ml-auto text-[11px] font-mono text-ink-muted">{col.count}</span>
                    </div>
                    {col.items.map((card) => (
                      <div
                        key={card.key}
                        className={`rounded-lg border border-line border-l-[3px] ${col.border} bg-surface p-2.5`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-mono text-[10px] font-bold text-ink-muted">{card.key}</span>
                          <span className="rounded border sf-badge-grey px-1.5 py-0.5 text-[10px] font-mono font-semibold">
                            {card.pts}pt
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-ink leading-tight">{card.title}</p>
                        <span className="mt-1.5 inline-block text-[10px] font-medium text-[var(--text-muted)]">
                          {card.tag}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="mb-14">
          <p className="text-xs font-bold uppercase tracking-widest text-accent mb-3">
            What&apos;s inside
          </p>
          <h2 className="text-3xl md:text-4xl font-black tracking-tight text-ink max-w-xl">
            Everything a shipping team needs.
          </h2>
          <p className="mt-3 text-ink-muted max-w-lg">
            Not a static mockup — a working agile workspace with persistent sprints, WIP enforcement, and RBAC you can wire directly to a MERN API.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: FolderKanban,
              badge: 'sf-badge-crimson',
              title: 'Drag-and-drop Kanban',
              desc: 'HTML5 drag & drop across columns with WIP limit alerts when columns exceed capacity. Keyboard status switcher included.',
            },
            {
              icon: Layers,
              badge: 'sf-badge-taupe',
              title: 'Sprint planning & carryover',
              desc: 'Create sprints, define goals, monitor committed vs completed story points, and carry over unfinished work cleanly.',
            },
            {
              icon: BarChart3,
              badge: 'sf-badge-slate',
              title: 'Live burndown & velocity',
              desc: 'Interactive SVG burndown curves, multi-sprint velocity comparisons, and per-engineer workload utilization.',
            },
            {
              icon: Shield,
              badge: 'sf-badge-grey',
              title: '4-role RBAC system',
              desc: 'Admin → Lead → Developer → Viewer. Switch active roles directly from the sidebar to inspect exact permissions.',
            },
            {
              icon: Command,
              badge: 'sf-badge-linen',
              title: '⌘K command palette',
              desc: 'Jump to any workspace view or open any issue by key immediately without lifting hands from the keyboard.',
            },
            {
              icon: Zap,
              badge: 'sf-badge-crimson',
              title: 'Backend-ready API layer',
              desc: 'Clean client service abstraction with Sandbox ↔ Live Express toggle and /health latency diagnostics.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="sf-card sf-card-hover p-6">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${f.badge} mb-4`}>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-bold text-ink mb-2">{f.title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── CTA Banner ───────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div
          className="relative overflow-hidden rounded-3xl border px-8 py-14 text-center noise"
          style={{
            background: 'var(--sidebar-bg)',
            borderColor: 'var(--sidebar-border)',
            color: 'var(--sidebar-text)',
          }}
        >
          <div className="mx-auto mb-6 h-1 w-20 rounded-full" style={{ background: '#cc998d' }} />
          <div className="relative">
            <h2 className="text-3xl md:text-4xl font-black tracking-tight" style={{ color: 'var(--sidebar-text)' }}>
              See it working in 10 seconds.
            </h2>
            <p className="mt-3 max-w-md mx-auto text-sm" style={{ color: 'var(--sidebar-muted)' }}>
              No install. No account. Open a seeded multi-project workspace with active sprints, issues, and analytics.
            </p>
            <button
              type="button"
              onClick={handleLaunchDemo}
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#ecebe4] px-7 py-3.5 text-sm font-bold text-[#1a2320] hover:bg-[#cc998d] transition-colors shadow-sm"
            >
              Launch workspace now
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="border-t border-line py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <span
              className="flex h-5 w-5 items-center justify-center rounded"
              style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Zap className="h-3 w-3" />
            </span>
            <span>SprintForge — MERN Stack Capstone Project</span>
          </div>
          <div className="flex items-center gap-4">
            <button type="button" onClick={handleLaunchDemo} className="hover:text-ink transition-colors">
              Live demo
            </button>
            <button type="button" onClick={() => navigate('/register')} className="hover:text-ink transition-colors">
              Create workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
