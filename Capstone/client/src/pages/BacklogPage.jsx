import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flag,
  Layers,
  Play,
  Plus,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatShortDate } from '../utils/formatters';
import { Avatar } from '../components/ui/Avatar';
import { PriorityBadge, StatusBadge, StatusIcon, TypeBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export function BacklogPage() {
  const {
    activeProject,
    activeSprint,
    projectSprints,
    projectIssues,
    membersById,
    setSelectedIssueId,
    openCreateIssueModal,
    updateIssue,
    createSprint,
    startSprint,
    completeSprint,
    can,
  } = useWorkspace();

  const [collapsed, setCollapsed] = useState({});
  const [sprintModalOpen, setSprintModalOpen] = useState(false);
  const [completeModalSprint, setCompleteModalSprint] = useState(null);
  const [carryoverTarget, setCarryoverTarget] = useState('');

  // Create Sprint Form
  const [sprintName, setSprintName] = useState('');
  const [sprintGoal, setSprintGoal] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 14 * 86400 * 1000).toISOString().slice(0, 10)
  );

  const visibleSprints = useMemo(
    () => projectSprints.filter((s) => s.status !== 'completed'),
    [projectSprints]
  );

  const plannedSprints = useMemo(
    () => projectSprints.filter((s) => s.status === 'planned'),
    [projectSprints]
  );

  const backlogIssues = useMemo(
    () => projectIssues.filter((i) => !i.sprintId),
    [projectIssues]
  );

  const toggleCollapse = (id) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateSprint = (e) => {
    e.preventDefault();
    if (!sprintName.trim()) return;
    createSprint({ name: sprintName, goal: sprintGoal, startDate, endDate });
    setSprintName('');
    setSprintGoal('');
    setSprintModalOpen(false);
  };

  const openCompleteSprintModal = (sprint) => {
    setCompleteModalSprint(sprint);
    setCarryoverTarget(plannedSprints[0]?.id || '');
  };

  const completeStats = useMemo(() => {
    if (!completeModalSprint) return { done: [], incomplete: [] };
    const list = projectIssues.filter((i) => i.sprintId === completeModalSprint.id);
    return {
      done: list.filter((i) => i.status === 'done'),
      incomplete: list.filter((i) => i.status !== 'done'),
    };
  }, [completeModalSprint, projectIssues]);

  const editable = can('editIssue');
  const canManageSprints = can('manageSprints');

  const renderIssueRow = (issue) => {
    const assignee = membersById[issue.assigneeId];
    return (
      <div
        key={issue.id}
        onClick={() => setSelectedIssueId(issue.id)}
        className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-2.5 hover:bg-subtle cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <StatusIcon status={issue.status} className="h-4 w-4 shrink-0" />
          <span className="font-mono text-xs font-semibold text-ink-muted shrink-0">
            {issue.key}
          </span>
          <TypeBadge type={issue.type} compact />
          <span className="truncate text-sm font-medium text-ink">
            {issue.title}
          </span>
        </div>

        <div
          className="flex items-center gap-2.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <PriorityBadge priority={issue.priority} compact />
          <StatusBadge status={issue.status} />
          <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded border border-line bg-subtle px-1.5 font-mono text-[11px] font-semibold text-ink tabular-nums">
            {issue.storyPoints}
          </span>
          <Avatar member={assignee} size="xs" />

          {editable && (
            <select
              aria-label={`Assign ${issue.key} to sprint`}
              value={issue.sprintId || ''}
              onChange={(e) =>
                updateIssue(issue.id, {
                  sprintId: e.target.value || null,
                  status: e.target.value
                    ? issue.status === 'backlog'
                      ? 'todo'
                      : issue.status
                    : 'backlog',
                })
              }
              className="sf-input px-2 py-1 text-[11px]"
            >
              <option value="">Backlog</option>
              {visibleSprints.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name.split('·')[0].trim()}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">
            Sprint Planning &amp; Product Backlog
          </h2>
          <p className="text-xs text-ink-muted">
            Organize sprints, allocate story points, and manage carryover for {activeProject?.name}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {can('createIssue') && (
            <button
              type="button"
              onClick={() => openCreateIssueModal({ sprintId: null, status: 'backlog' })}
              className="btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              New Backlog Item
            </button>
          )}
          <button
            type="button"
            disabled={!canManageSprints}
            onClick={() => setSprintModalOpen(true)}
            className="btn-accent inline-flex items-center gap-1.5 px-3.5 py-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
            title={canManageSprints ? 'Plan a new sprint' : 'Only Admins and Leads can create sprints'}
          >
            <Plus className="h-3.5 w-3.5" />
            Create Sprint
          </button>
        </div>
      </div>

      {/* Active & Planned Sprints */}
      <div className="space-y-4">
        {visibleSprints.map((sprint) => {
          const issues = projectIssues.filter((i) => i.sprintId === sprint.id);
          const totalPts = issues.reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
          const donePts = issues
            .filter((i) => i.status === 'done')
            .reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
          const isCollapsed = Boolean(collapsed[sprint.id]);

          return (
            <div key={sprint.id} className="sf-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-subtle/70 px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleCollapse(sprint.id)}
                  className="flex items-center gap-2.5 text-left"
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 text-ink-muted" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-ink-muted" />
                  )}
                  <span className="text-sm font-bold text-ink">
                    {sprint.name}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                      sprint.status === 'active'
                        ? 'sf-badge-slate'
                        : 'sf-badge-grey'
                    }`}
                  >
                    {sprint.status}
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 text-xs text-ink-muted">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatShortDate(sprint.startDate)} – {formatShortDate(sprint.endDate)}
                  </span>
                </button>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-ink-muted tabular-nums">
                    {issues.length} issues · {donePts}/{totalPts} pts
                  </span>

                  {sprint.status === 'planned' && canManageSprints && (
                    <button
                      type="button"
                      onClick={() => startSprint(sprint.id)}
                      className="inline-flex items-center gap-1 rounded-lg sf-proj-slate px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity"
                    >
                      <Play className="h-3 w-3" />
                      Start Sprint
                    </button>
                  )}

                  {sprint.status === 'active' && canManageSprints && (
                    <button
                      type="button"
                      onClick={() => openCompleteSprintModal(sprint)}
                      className="btn-accent inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                    >
                      <Flag className="h-3 w-3" />
                      Complete Sprint
                    </button>
                  )}
                </div>
              </div>

              {!isCollapsed && (
                <div>
                  {sprint.goal && (
                    <div className="border-b border-line px-4 py-2 text-xs text-ink-muted">
                      <span className="font-semibold text-ink">Goal:</span>{' '}
                      {sprint.goal}
                    </div>
                  )}
                  {issues.length === 0 ? (
                    <div className="p-6 text-center text-xs text-ink-muted">
                      No issues scheduled in this sprint yet. Move items from the backlog below.
                    </div>
                  ) : (
                    <div className="divide-y divide-def">
                      {issues.map(renderIssueRow)}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Product Backlog */}
      <div className="sf-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-subtle/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-bold text-ink">Product Backlog</h3>
            <span className="rounded-full border sf-badge-grey px-2 py-0.5 text-[11px] font-mono font-semibold">
              {backlogIssues.length}
            </span>
          </div>
          {activeSprint && backlogIssues.length > 0 && (
            <span className="text-xs text-ink-muted">
              Use the sprint dropdown on any item to pull it into {activeSprint.name.split('·')[0]}
            </span>
          )}
        </div>

        {backlogIssues.length === 0 ? (
          <div className="p-8 text-center text-xs text-ink-muted">
            Product backlog is empty. Create new upcoming items to groom future sprints.
          </div>
        ) : (
          <div className="divide-y divide-def">
            {backlogIssues.map(renderIssueRow)}
          </div>
        )}
      </div>

      {/* Create Sprint Modal */}
      <Modal
        open={sprintModalOpen}
        onClose={() => setSprintModalOpen(false)}
        title="Create New Sprint"
        subtitle={`Plan an upcoming iteration for ${activeProject?.name}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateSprint} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Sprint Name *
            </label>
            <input
              type="text"
              required
              value={sprintName}
              onChange={(e) => setSprintName(e.target.value)}
              placeholder="e.g., Sprint 15 · Performance & Export"
              className="sf-input w-full px-3.5 py-2 text-sm"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Sprint Goal
            </label>
            <textarea
              rows={2}
              value={sprintGoal}
              onChange={(e) => setSprintGoal(e.target.value)}
              placeholder="What outcome defines a successful sprint?"
              className="sf-input w-full px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Start Date
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="sf-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                End Date
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="sf-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSprintModalOpen(false)}
              className="btn-ghost px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-accent px-4 py-2 text-xs"
            >
              Create Sprint
            </button>
          </div>
        </form>
      </Modal>

      {/* Complete Sprint Carryover Modal */}
      <Modal
        open={Boolean(completeModalSprint)}
        onClose={() => setCompleteModalSprint(null)}
        title={`Complete ${completeModalSprint?.name || 'Sprint'}`}
        subtitle="Review completed work and route unfinished carryover issues"
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border sf-badge-slate p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                Completed
              </div>
              <p className="mt-1 text-xl font-bold text-ink tabular-nums">
                {completeStats.done.length} issues
              </p>
            </div>
            <div className="rounded-xl border sf-badge-taupe p-3">
              <div className="text-xs font-semibold">
                Incomplete Carryover
              </div>
              <p className="mt-1 text-xl font-bold text-ink tabular-nums">
                {completeStats.incomplete.length} issues
              </p>
            </div>
          </div>

          {completeStats.incomplete.length === 0 ? (
            <p className="rounded-xl border border-line bg-subtle/50 px-3 py-2 text-xs text-ink-muted">
              All issues in this sprint are done — no carryover needed.
            </p>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Move {completeStats.incomplete.length} unfinished issues to:
              </label>
              <select
                value={carryoverTarget}
                onChange={(e) => setCarryoverTarget(e.target.value)}
                className="sf-input w-full px-3 py-2 text-xs"
              >
                <option value="">Product Backlog</option>
                {plannedSprints.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCompleteModalSprint(null)}
              className="btn-ghost px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                completeSprint(completeModalSprint.id, carryoverTarget || null);
                setCompleteModalSprint(null);
              }}
              className="btn-accent px-4 py-2 text-xs"
            >
              Complete Sprint
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
