import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Plus,
  Search,
  Settings,
  Users,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { StatusIcon } from './Badge';

export function CommandPalette() {
  const navigate = useNavigate();
  const {
    commandOpen,
    setCommandOpen,
    state,
    setSelectedIssueId,
    setActiveProjectId,
    openCreateIssueModal,
  } = useWorkspace();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandOpen]);

  useEffect(() => {
    if (!commandOpen) setQuery('');
  }, [commandOpen]);

  const navItems = useMemo(
    () => [
      { id: 'nav-overview', label: 'Go to Executive Overview', icon: LayoutDashboard, path: '/app/overview' },
      { id: 'nav-board', label: 'Go to Kanban Board', icon: FolderKanban, path: '/app/board' },
      { id: 'nav-backlog', label: 'Go to Sprints & Backlog', icon: Layers, path: '/app/backlog' },
      { id: 'nav-analytics', label: 'Go to Sprint Analytics', icon: BarChart3, path: '/app/analytics' },
      { id: 'nav-team', label: 'Go to Team & RBAC', icon: Users, path: '/app/team' },
      { id: 'nav-settings', label: 'Go to Workspace & API Settings', icon: Settings, path: '/app/settings' },
    ],
    []
  );

  const normalized = query.trim().toLowerCase();

  const matchingNav = useMemo(
    () => navItems.filter((item) => item.label.toLowerCase().includes(normalized)),
    [navItems, normalized]
  );

  const matchingIssues = useMemo(() => {
    return state.issues
      .filter(
        (iss) =>
          iss.key.toLowerCase().includes(normalized) ||
          iss.title.toLowerCase().includes(normalized)
      )
      .slice(0, 8);
  }, [state.issues, normalized]);

  if (!commandOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#161e1b]/65 backdrop-blur-xs pt-[12vh] px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setCommandOpen(false);
      }}
    >
      <div className="w-full max-w-xl rounded-2xl border border-line bg-surface shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search className="h-4 w-4 text-ink-muted" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search issues by key or title, or jump to a view..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="rounded border border-line bg-subtle px-1.5 py-0.5 text-[10px] font-mono text-ink-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          <div>
            <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Quick Actions
            </p>
            <button
              type="button"
              onClick={() => {
                setCommandOpen(false);
                openCreateIssueModal();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-[var(--accent-soft)] hover:text-accent transition-colors"
            >
              <Plus className="h-4 w-4 text-accent" />
              <span>Create New Issue</span>
            </button>
          </div>

          {matchingIssues.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Issues
              </p>
              <div className="space-y-0.5">
                {matchingIssues.map((iss) => (
                  <button
                    key={iss.id}
                    type="button"
                    onClick={() => {
                      setActiveProjectId(iss.projectId);
                      setSelectedIssueId(iss.id);
                      setCommandOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-subtle transition-colors"
                  >
                    <StatusIcon status={iss.status} className="h-4 w-4 shrink-0" />
                    <span className="font-mono text-xs text-ink-muted shrink-0">{iss.key}</span>
                    <span className="truncate text-ink">{iss.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingNav.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Navigation
              </p>
              <div className="space-y-0.5">
                {matchingNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setCommandOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-subtle transition-colors"
                    >
                      <Icon className="h-4 w-4 text-ink-muted" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
