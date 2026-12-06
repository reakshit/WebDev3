import { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Check,
  ChevronDown,
  Database,
  FolderKanban,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Shield,
  Sun,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { WORKSPACE_ROLES } from '../../utils/constants';
import { formatRelativeTime, getDaysRemaining } from '../../utils/formatters';
import { Avatar } from '../ui/Avatar';
import { RoleBadge } from '../ui/Badge';
import { CommandPalette } from '../ui/CommandPalette';
import { ToastContainer } from '../ui/ToastContainer';
import { CreateIssueModal } from '../issues/CreateIssueModal';
import { IssueDetailModal } from '../issues/IssueDetailModal';

/* ── Sidebar palette tokens mapped directly to CSS custom properties ── */
const SB = {
  bg:         'var(--sidebar-bg)',
  text:       'var(--sidebar-text)',
  muted:      'var(--sidebar-muted)',
  border:     'var(--sidebar-border)',
  hover:      'var(--sidebar-hover)',
  active:     'var(--sidebar-active)',
  activeText: 'var(--sidebar-active-text)',
  badgeBg:    'rgba(236, 235, 228, 0.12)',
};

export function AppLayout() {
  const { theme, toggleTheme } = useTheme();
  const {
    state,
    currentUser,
    activeProject,
    activeSprint,
    projectIssues,
    membersById,
    setActiveProjectId,
    setSelectedIssueId,
    openCreateIssueModal,
    setCommandOpen,
    markNotificationRead,
    markAllNotificationsRead,
    switchDemoRole,
    logout,
    can,
    apiConfig,
  } = useWorkspace();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const activeSprintProgress = useMemo(() => {
    if (!activeSprint) return { pct: 0, donePts: 0, totalPts: 0, daysLeft: null };
    const sprintIssues = projectIssues.filter((i) => i.sprintId === activeSprint.id);
    const totalPts = sprintIssues.reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
    const donePts = sprintIssues
      .filter((i) => i.status === 'done')
      .reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
    const pct = totalPts > 0 ? Math.round((donePts / totalPts) * 100) : 0;
    return { pct, donePts, totalPts, daysLeft: getDaysRemaining(activeSprint.endDate) };
  }, [activeSprint, projectIssues]);

  const navLinks = [
    { to: '/app/overview', label: 'Overview', icon: LayoutDashboard },
    {
      to: '/app/board',
      label: 'Board',
      icon: FolderKanban,
      badge: activeSprint
        ? projectIssues.filter((i) => i.sprintId === activeSprint.id).length
        : projectIssues.filter((i) => i.status !== 'backlog').length,
    },
    {
      to: '/app/backlog',
      label: 'Backlog',
      icon: Layers,
      badge: projectIssues.filter((i) => !i.sprintId).length,
    },
    { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/app/team', label: 'Team', icon: Users },
    { to: '/app/settings', label: 'Settings', icon: Settings },
  ];

  const pageTitle =
    navLinks.find((n) => location.pathname.startsWith(n.to))?.label || 'Workspace';

  const sidebarContent = (
    <div className="flex h-full flex-col" style={{ background: SB.bg }}>

      {/* Brand Header */}
      <div
        className="flex items-center justify-between px-4 h-14"
        style={{ borderBottom: `1px solid ${SB.border}` }}
      >
        <button type="button" onClick={() => navigate('/')} className="flex items-center gap-2 group">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Zap className="h-3.5 w-3.5" />
          </span>
          <div className="text-left">
            <span className="block text-sm font-bold tracking-tight leading-tight" style={{ color: SB.text }}>
              SprintForge
            </span>
            <span className="block text-[11px] truncate max-w-[130px]" style={{ color: SB.muted }}>
              {state.workspaceName}
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1"
          style={{ color: SB.muted }}
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Project Switcher */}
      <div className="px-3 pt-3 pb-2 relative">
        <button
          type="button"
          onClick={() => setProjectMenuOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 transition-colors"
          style={{
            border: `1px solid ${SB.border}`,
            background: 'rgba(236, 235, 228, 0.06)',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = SB.hover; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(236, 235, 228, 0.06)'; }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`h-5 w-5 rounded-md text-[10px] font-black flex items-center justify-center shrink-0 ${activeProject?.color || 'sf-proj-crimson'}`}
            >
              {activeProject?.key?.slice(0, 1)}
            </span>
            <div className="min-w-0 text-left">
              <p className="truncate text-xs font-semibold leading-tight" style={{ color: SB.text }}>
                {activeProject?.name}
              </p>
              <p className="text-[11px]" style={{ color: SB.muted }}>{activeProject?.key} · {projectIssues.length} issues</p>
            </div>
          </div>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" style={{ color: SB.muted }} />
        </button>

        {projectMenuOpen && (
          <div
            className="absolute left-3 right-3 top-[72px] z-30 rounded-xl p-1.5 shadow-xl border border-line bg-surface"
          >
            {state.projects.map((proj) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => { setActiveProjectId(proj.id); setProjectMenuOpen(false); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-ink hover:bg-subtle transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`h-5 w-5 rounded text-[10px] font-black flex items-center justify-center shrink-0 ${proj.color || 'sf-proj-crimson'}`}>
                    {proj.key.slice(0, 1)}
                  </span>
                  <span className="truncate font-medium">{proj.name}</span>
                </div>
                {proj.id === activeProject?.id && <Check className="h-3.5 w-3.5 text-accent" />}
              </button>
            ))}
            <div className="mt-1 pt-1 border-t border-line">
              <button
                type="button"
                onClick={() => { setProjectMenuOpen(false); navigate('/app/settings'); }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-accent hover:bg-[var(--accent-soft)] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                New project
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5">
        {navLinks.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive ? 'nav-active' : ''
                }`
              }
              style={({ isActive }) => ({
                color: isActive ? SB.activeText : SB.text,
                background: isActive ? SB.active : 'transparent',
              })}
              onMouseEnter={(e) => {
                if (!e.currentTarget.classList.contains('nav-active'))
                  e.currentTarget.style.background = SB.hover;
              }}
              onMouseLeave={(e) => {
                if (!e.currentTarget.classList.contains('nav-active'))
                  e.currentTarget.style.background = 'transparent';
              }}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                {link.label}
              </span>
              {typeof link.badge === 'number' && link.badge > 0 && (
                <span
                  className="rounded-md px-1.5 py-0.5 text-[11px] font-mono font-semibold tabular-nums"
                  style={{ background: SB.badgeBg, color: SB.text }}
                >
                  {link.badge}
                </span>
              )}
            </NavLink>
          );
        })}

        {/* Active sprint card */}
        {activeSprint && (
          <div
            className="mt-4 mx-1 rounded-xl p-3"
            style={{ border: `1px solid ${SB.border}`, background: 'rgba(236, 235, 228, 0.05)' }}
          >
            <div className="flex items-center justify-between gap-1 mb-1.5">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: SB.text }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: '#cc998d' }} />
                Active Sprint
              </span>
              {activeSprintProgress.daysLeft !== null && (
                <span className="text-[11px] font-mono tabular-nums" style={{ color: SB.muted }}>
                  {activeSprintProgress.daysLeft >= 0 ? `${activeSprintProgress.daysLeft}d` : 'ended'}
                </span>
              )}
            </div>
            <p className="text-xs font-semibold truncate leading-tight" style={{ color: SB.text }}>
              {activeSprint.name}
            </p>
            <div className="mt-2 h-1 w-full rounded-full overflow-hidden" style={{ background: 'rgba(236, 235, 228, 0.14)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${activeSprintProgress.pct}%`, background: '#cc998d' }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[11px] tabular-nums" style={{ color: SB.muted }}>
              <span>{activeSprintProgress.donePts}/{activeSprintProgress.totalPts} pts</span>
              <span>{activeSprintProgress.pct}%</span>
            </div>
          </div>
        )}
      </nav>

      {/* RBAC Switcher */}
      <div className="px-3 py-2" style={{ borderTop: `1px solid ${SB.border}` }}>
        <div className="rounded-lg p-2 mb-2" style={{ background: 'rgba(236, 235, 228, 0.06)' }}>
          <div className="flex items-center gap-1.5 mb-2">
            <Shield className="h-3 w-3" style={{ color: '#cc998d' }} />
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: SB.muted }}>
              View as role
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {WORKSPACE_ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => switchDemoRole(r.id)}
                title={r.description}
                className="rounded-md py-1 text-[10px] font-semibold transition-colors"
                style={
                  currentUser?.role === r.id
                    ? { background: 'var(--accent)', color: 'var(--accent-fg)' }
                    : { color: SB.muted, background: 'transparent' }
                }
                onMouseEnter={(e) => {
                  if (currentUser?.role !== r.id) e.currentTarget.style.background = SB.hover;
                }}
                onMouseLeave={(e) => {
                  if (currentUser?.role !== r.id) e.currentTarget.style.background = 'transparent';
                }}
              >
                {r.id === 'member' ? 'Dev' : r.label.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* User row */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar member={currentUser} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold leading-tight" style={{ color: SB.text }}>
                {currentUser?.name}
              </p>
              <RoleBadge role={currentUser?.role} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => { logout(); navigate('/login'); }}
            title="Sign out"
            className="rounded-lg p-1.5 transition-colors"
            style={{ color: SB.muted }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#cc998d'; e.currentTarget.style.background = SB.hover; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = SB.muted; e.currentTarget.style.background = 'transparent'; }}
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-base">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-56 shrink-0">{sidebarContent}</aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-[#161e1b]/60 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 max-w-[85vw] h-full z-50">{sidebarContent}</aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header
          className="flex h-14 shrink-0 items-center justify-between gap-3 backdrop-blur-md px-4 sm:px-5 z-20 border-b border-line bg-surface"
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-ink-muted hover:bg-subtle transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                <span className="font-mono font-bold text-ink">{activeProject?.key}</span>
                <span>/</span>
                <span className="truncate">{pageTitle}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Search trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex items-center gap-2 rounded-lg border border-line bg-base px-3 py-1.5 text-xs text-ink-muted hover:border-[var(--border-strong)] transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search...</span>
              <kbd className="ml-2 rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>

            {/* API mode pill */}
            <button
              type="button"
              onClick={() => navigate('/app/settings')}
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors border ${
                apiConfig.mode === 'live'
                  ? 'sf-badge-crimson'
                  : 'border-line bg-base text-ink-muted hover:border-[var(--border-strong)]'
              }`}
            >
              <Database className="h-3 w-3" />
              {apiConfig.mode === 'live' ? 'Live API' : 'Sandbox'}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((p) => !p)}
                className="relative rounded-lg border border-line bg-surface p-1.5 text-ink-muted hover:border-[var(--border-strong)] hover:text-ink transition-colors"
                aria-label="Toggle notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold"
                    style={{ background: 'var(--accent)', color: 'var(--accent-fg)' }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <div
                  className="absolute right-0 mt-2 w-80 rounded-2xl border border-line bg-surface shadow-2xl z-40 overflow-hidden"
                >
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <span className="text-xs font-bold text-ink">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-semibold text-accent hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-def">
                    {state.notifications.map((notif) => {
                      const actor = membersById[notif.actorId];
                      return (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(notif.id);
                            if (notif.issueId) setSelectedIssueId(notif.issueId);
                            setNotificationsOpen(false);
                          }}
                          className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-subtle"
                          style={{ background: !notif.read ? 'var(--accent-soft)' : 'transparent' }}
                        >
                          <Avatar member={actor} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-ink-muted">
                              <span className="font-semibold text-ink">{actor?.name || 'Teammate'}</span> {notif.message}
                            </p>
                            <p className="mt-1 text-[11px] text-[var(--text-muted)]">{formatRelativeTime(notif.createdAt)}</p>
                          </div>
                          {!notif.read && (
                            <span className="mt-2 h-2 w-2 rounded-full shrink-0" style={{ background: 'var(--accent)' }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-line bg-surface p-1.5 text-ink-muted hover:border-[var(--border-strong)] hover:text-ink transition-colors"
              aria-label="Toggle color mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* New Issue CTA */}
            <button
              type="button"
              onClick={() => openCreateIssueModal()}
              disabled={!can('createIssue')}
              className="btn-accent inline-flex items-center gap-1.5 px-3 py-1.5 text-xs disabled:opacity-40 shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New issue</span>
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-base">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Global overlays */}
      <CommandPalette />
      <CreateIssueModal />
      <IssueDetailModal />
      <ToastContainer />
    </div>
  );
}
