import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart2,
  CheckCircle2,
  Flame,
  Plus,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { ISSUE_STATUSES } from '../utils/constants';
import { formatRelativeTime, formatShortDate, getDaysRemaining } from '../utils/formatters';
import { Avatar } from '../components/ui/Avatar';
import { PriorityBadge, StatusBadge, StatusIcon, TypeBadge } from '../components/ui/Badge';
import { BurndownChart } from '../components/charts/BurndownChart';

export function OverviewPage() {
  const navigate = useNavigate();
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
    can,
  } = useWorkspace();

  const sprintIssues = useMemo(() => {
    if (!activeSprint) return projectIssues.filter((i) => i.status !== 'backlog');
    return projectIssues.filter((i) => i.sprintId === activeSprint.id);
  }, [activeSprint, projectIssues]);

  const metrics = useMemo(() => {
    const totalPts  = sprintIssues.reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
    const donePts   = sprintIssues.filter((i) => i.status === 'done').reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
    const pct       = totalPts > 0 ? Math.round((donePts / totalPts) * 100) : 0;
    const urgent    = projectIssues.filter((i) => i.status !== 'done' && (i.priority === 'urgent' || i.priority === 'high')).length;
    const inReview  = sprintIssues.filter((i) => i.status === 'in_review').length;
    const inProg    = sprintIssues.filter((i) => i.status === 'in_progress').length;
    const done      = sprintIssues.filter((i) => i.status === 'done').length;
    return { totalPts, donePts, pct, urgent, inReview, inProg, done };
  }, [sprintIssues, projectIssues]);

  const myTasks = useMemo(
    () => projectIssues.filter((i) => i.assigneeId === currentUser?.id && i.status !== 'done').slice(0, 6),
    [projectIssues, currentUser?.id]
  );

  const daysLeft = getDaysRemaining(activeSprint?.endDate);

  /* ─── Status distribution ─── */
  const statusDist = useMemo(
    () =>
      ISSUE_STATUSES.map((s) => ({
        ...s,
        count: projectIssues.filter((i) => i.status === s.id).length,
      })),
    [projectIssues]
  );
  const totalIssues = projectIssues.length;

  /* ─── Recent blockers ─── */
  const blockers = useMemo(
    () => projectIssues.filter((i) => (i.priority === 'urgent' || i.priority === 'high') && i.status !== 'done').slice(0, 4),
    [projectIssues]
  );

  return (
    <div className="space-y-6">

      {/* ── Editorial Sprint Ledger Banner ──────────────── */}
      <div
        className="relative overflow-hidden rounded-2xl border noise"
        style={{
          background: 'var(--sidebar-bg)',
          borderColor: 'var(--sidebar-border)',
          color: 'var(--sidebar-text)',
        }}
      >
        {/* Top Crimson & Taupe ledger bar */}
        <div className="flex h-1 w-full">
          <div className="w-1/3" style={{ background: '#6a0136' }} />
          <div className="w-1/3" style={{ background: '#cc998d' }} />
          <div className="w-1/3" style={{ background: 'rgba(236, 235, 228, 0.25)' }} />
        </div>

        <div className="relative p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              {/* Sprint label */}
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <span
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"
                  style={{
                    background: 'rgba(236, 235, 228, 0.12)',
                    color: 'var(--sidebar-text)',
                    border: '1px solid var(--sidebar-border)',
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: '#cc998d' }} />
                  {activeSprint ? 'Active Sprint' : 'No Active Sprint'}
                </span>
                {daysLeft !== null && (
                  <span className="text-xs font-mono" style={{ color: 'var(--sidebar-muted)' }}>
                    {formatShortDate(activeSprint.startDate)} → {formatShortDate(activeSprint.endDate)}
                    {' · '}
                    {daysLeft >= 0 ? `${daysLeft} days left` : 'overdue'}
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight" style={{ color: 'var(--sidebar-text)' }}>
                {activeSprint?.name || activeProject?.name}
              </h2>
              {activeSprint?.goal && (
                <p className="mt-2 text-sm max-w-xl leading-relaxed" style={{ color: 'var(--sidebar-muted)' }}>
                  {activeSprint.goal}
                </p>
              )}

              {/* Stat pills — restrained 5-palette indicators */}
              <div className="mt-5 flex flex-wrap gap-3">
                {[
                  { label: 'Done', val: metrics.done, marker: '#ecebe4' },
                  { label: 'In Progress', val: metrics.inProg, marker: '#cc998d' },
                  { label: 'In Review', val: metrics.inReview, marker: '#6a0136' },
                  { label: 'Urgent / High', val: metrics.urgent, marker: '#cc998d' },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-xl px-3.5 py-2.5 min-w-[92px]"
                    style={{
                      background: 'rgba(22, 30, 27, 0.28)',
                      border: '1px solid var(--sidebar-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xl font-black tabular-nums leading-none" style={{ color: 'var(--sidebar-text)' }}>
                        {s.val}
                      </p>
                      <span className="h-2 w-2 rounded-full" style={{ background: s.marker }} />
                    </div>
                    <p className="text-[11px] font-medium mt-1" style={{ color: 'var(--sidebar-muted)' }}>
                      {s.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Circular progress */}
            <div className="shrink-0 flex flex-col items-center gap-2">
              <div className="relative h-28 w-28">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="rgba(236, 235, 228, 0.16)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#cc998d"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 40}`}
                    strokeDashoffset={`${2 * Math.PI * 40 * (1 - metrics.pct / 100)}`}
                    style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black tabular-nums" style={{ color: 'var(--sidebar-text)' }}>
                    {metrics.pct}%
                  </span>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--sidebar-muted)' }}>
                    done
                  </span>
                </div>
              </div>
              <p className="text-xs font-mono tabular-nums" style={{ color: 'var(--sidebar-muted)' }}>
                {metrics.donePts}/{metrics.totalPts} pts
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-6 h-1.5 w-full rounded-full" style={{ background: 'rgba(236, 235, 228, 0.16)' }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${metrics.pct}%`, background: '#cc998d' }}
            />
          </div>

          {/* Quick actions */}
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('/app/board')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ecebe4] px-3.5 py-2 text-xs font-bold text-[#1a2320] hover:bg-[#cc998d] transition-colors"
            >
              Open Kanban Board <ArrowRight className="h-3.5 w-3.5" />
            </button>
            {can('createIssue') && (
              <button
                type="button"
                onClick={() => openCreateIssueModal()}
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors"
                style={{
                  background: 'rgba(236, 235, 228, 0.10)',
                  border: '1px solid var(--sidebar-border)',
                  color: 'var(--sidebar-text)',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(236, 235, 228, 0.18)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(236, 235, 228, 0.10)'; }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Issue
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── 3-column main grid ───────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Left 2/3 — Burndown + My tasks */}
        <div className="xl:col-span-2 space-y-5">

          {/* Burndown */}
          <div className="sf-card p-5">
            <BurndownChart
              totalPoints={metrics.totalPts}
              completedPoints={metrics.donePts}
              sprintName={activeSprint?.name || activeProject?.name}
            />
          </div>

          {/* My tasks */}
          <div className="sf-card overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-line">
              <div>
                <h3 className="text-sm font-bold text-ink">
                  Assigned to you
                </h3>
                <p className="text-xs text-ink-muted">
                  {currentUser?.name} · open issues in {activeProject?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/app/board')}
                className="text-xs font-bold text-accent hover:underline"
              >
                View board →
              </button>
            </div>

            {myTasks.length === 0 ? (
              <div className="p-10 text-center text-sm text-ink-muted">
                No open issues assigned to you right now.
              </div>
            ) : (
              <div className="divide-y divide-def">
                {myTasks.map((issue) => (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => setSelectedIssueId(issue.id)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-subtle transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StatusIcon status={issue.status} className="h-4 w-4 shrink-0" />
                      <span className="font-mono text-xs shrink-0 text-ink-muted">
                        {issue.key}
                      </span>
                      <TypeBadge type={issue.type} compact />
                      <span className="truncate text-sm font-medium text-ink">
                        {issue.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <PriorityBadge priority={issue.priority} compact />
                      <StatusBadge status={issue.status} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1/3 — Status dist + Blockers + Activity */}
        <div className="space-y-5">

          {/* Status distribution */}
          <div className="sf-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <BarChart2 className="h-4 w-4 text-accent" />
              <h3 className="text-sm font-bold text-ink">
                Issue breakdown
              </h3>
            </div>

            {/* Segmented bar */}
            <div className="flex h-2 w-full overflow-hidden rounded-full gap-px mb-4 bg-subtle">
              {totalIssues === 0 ? (
                <div className="h-full w-full rounded-full bg-subtle" />
              ) : (
                statusDist
                  .filter((s) => s.count > 0)
                  .map((s) => (
                    <div
                      key={s.id}
                      style={{ width: `${(s.count / totalIssues) * 100}%` }}
                      className={`h-full ${s.dot} transition-all`}
                      title={`${s.label}: ${s.count}`}
                    />
                  ))
              )}
            </div>

            <div className="space-y-2">
              {statusDist.map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-ink-muted">
                    <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                    {s.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1 rounded-full overflow-hidden bg-subtle">
                      <div
                        className={`h-full ${s.dot} rounded-full`}
                        style={{ width: totalIssues > 0 ? `${(s.count / totalIssues) * 100}%` : '0%' }}
                      />
                    </div>
                    <span className="font-mono font-bold w-6 text-right tabular-nums text-ink">
                      {s.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Blockers / high priority */}
          <div className="sf-card overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-line">
              <Flame className="h-4 w-4 text-accent" />
              <h3 className="text-sm font-bold text-ink">
                Needs attention
              </h3>
              {metrics.urgent > 0 && (
                <span className="ml-auto rounded-full border sf-badge-crimson px-2 py-0.5 text-[11px] font-bold">
                  {metrics.urgent}
                </span>
              )}
            </div>
            {blockers.length === 0 ? (
              <div className="p-6 text-center">
                <CheckCircle2 className="h-8 w-8 sf-text-slate mx-auto mb-2 opacity-80" />
                <p className="text-xs text-ink-muted">No urgent blockers — clear runway.</p>
              </div>
            ) : (
              <div className="divide-y divide-def">
                {blockers.map((issue) => (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => setSelectedIssueId(issue.id)}
                    className="flex w-full items-start gap-2.5 px-4 py-3 text-left hover:bg-subtle transition-colors"
                  >
                    <PriorityBadge priority={issue.priority} compact />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate text-ink">
                        {issue.title}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="font-mono text-[11px] text-ink-muted">{issue.key}</span>
                        <span className="text-[11px] text-ink-muted">·</span>
                        <StatusBadge status={issue.status} />
                      </div>
                    </div>
                    <Avatar member={membersById[issue.assigneeId]} size="xs" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Activity feed */}
          <div className="sf-card overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-line">
              <Activity className="h-4 w-4 text-accent" />
              <h3 className="text-sm font-bold text-ink">Activity</h3>
            </div>
            <div className="p-4 space-y-4">
              {(state.activities || []).slice(0, 6).map((act, idx) => {
                const actor = membersById[act.actorId];
                return (
                  <div key={act.id} className="flex items-start gap-2.5">
                    <div className="flex flex-col items-center">
                      <Avatar member={actor} size="xs" className="shrink-0" />
                      {idx < Math.min((state.activities || []).length, 6) - 1 && (
                        <div className="mt-1 w-px flex-1 min-h-[16px] bg-line" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 pb-1">
                      <p className="text-xs leading-relaxed text-ink-muted">
                        <span className="font-semibold text-ink">
                          {actor?.name?.split(' ')[0] || 'User'}
                        </span>
                        {' '}{act.action}{' '}
                        <span className="font-semibold text-accent">
                          {act.target.split('·')[0].trim()}
                        </span>
                      </p>
                      <p className="text-[11px] mt-0.5 text-[var(--text-muted)]">
                        {formatRelativeTime(act.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Project quick-switcher row ───────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {state.projects.map((proj) => {
          const pIssues   = state.issues.filter((i) => i.projectId === proj.id);
          const pSprints  = state.sprints.filter((s) => s.projectId === proj.id);
          const activeSpr = pSprints.find((s) => s.status === 'active');
          const donePts   = pIssues.filter((i) => i.status === 'done').reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
          const totalPts  = pIssues.reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
          const pct       = totalPts > 0 ? Math.round((donePts / totalPts) * 100) : 0;
          const isActive  = proj.id === activeProject?.id;

          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => {
                setActiveProjectId(proj.id);
                navigate('/app/board');
              }}
              className={`sf-card sf-card-hover text-left p-4 ${isActive ? 'ring-2 ring-[var(--accent)]' : ''}`}
            >
              <div className="flex items-center gap-2.5 mb-3">
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-black ${proj.color || 'sf-proj-crimson'}`}>
                  {proj.key}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate text-ink">{proj.name}</p>
                  <p className="text-[11px] text-ink-muted">
                    {activeSpr ? activeSpr.name.split('·')[0].trim() : 'No active sprint'}
                  </p>
                </div>
                {isActive && (
                  <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full border sf-badge-crimson">
                    Current
                  </span>
                )}
              </div>
              <div className="h-1 w-full rounded-full overflow-hidden bg-subtle">
                <div className="h-full rounded-full progress-fill transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex justify-between mt-2 text-[11px] tabular-nums text-ink-muted">
                <span>{pIssues.length} issues</span>
                <span>{donePts}/{totalPts} pts ({pct}%)</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
