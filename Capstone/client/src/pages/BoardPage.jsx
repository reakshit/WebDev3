import { useMemo, useState } from 'react';
import { AlertTriangle, Filter, Plus, RotateCcw, Search } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { BOARD_COLUMNS, ISSUE_PRIORITIES, ISSUE_TYPES } from '../utils/constants';
import { IssueCard } from '../components/issues/IssueCard';

export function BoardPage() {
  const {
    state,
    activeProject,
    activeSprint,
    projectSprints,
    projectIssues,
    updateIssue,
    openCreateIssueModal,
    can,
    pushToast,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [sprintFilter, setSprintFilter] = useState('active');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const selectedSprintId =
    sprintFilter === 'active' ? activeSprint?.id || 'all' : sprintFilter;

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projectIssues.filter((issue) => {
      if (issue.status === 'backlog') return false;
      if (selectedSprintId !== 'all' && issue.sprintId !== selectedSprintId) return false;
      if (assigneeFilter === 'unassigned' && issue.assigneeId) return false;
      if (
        assigneeFilter !== 'all' &&
        assigneeFilter !== 'unassigned' &&
        issue.assigneeId !== assigneeFilter
      ) {
        return false;
      }
      if (priorityFilter !== 'all' && issue.priority !== priorityFilter) return false;
      if (typeFilter !== 'all' && issue.type !== typeFilter) return false;
      if (
        q &&
        !issue.title.toLowerCase().includes(q) &&
        !issue.key.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    projectIssues,
    selectedSprintId,
    assigneeFilter,
    priorityFilter,
    typeFilter,
    searchQuery,
  ]);

  const hasFilters =
    searchQuery !== '' ||
    assigneeFilter !== 'all' ||
    priorityFilter !== 'all' ||
    typeFilter !== 'all' ||
    sprintFilter !== 'active';

  const resetFilters = () => {
    setSearchQuery('');
    setSprintFilter('active');
    setAssigneeFilter('all');
    setPriorityFilter('all');
    setTypeFilter('all');
  };

  const handleStatusMove = (issueId, targetStatus) => {
    const issue = projectIssues.find((i) => i.id === issueId);
    if (!issue || issue.status === targetStatus) return;
    updateIssue(issueId, { status: targetStatus });
    pushToast(`Moved ${issue.key} to ${targetStatus.replace('_', ' ')}`, 'info');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="sf-card p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter board by key or title..."
              className="sf-input w-full pl-9 pr-3 py-1.5 text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Filter className="h-3.5 w-3.5 hidden sm:block" />
            <select
              value={sprintFilter}
              onChange={(e) => setSprintFilter(e.target.value)}
              className="sf-input px-2.5 py-1.5 text-xs"
            >
              <option value="active">
                {activeSprint ? `Active: ${activeSprint.name}` : 'All Sprints'}
              </option>
              <option value="all">All Project Board Issues</option>
              {projectSprints.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.status})
                </option>
              ))}
            </select>
          </div>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="sf-input px-2.5 py-1.5 text-xs"
          >
            <option value="all">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {state.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="sf-input px-2.5 py-1.5 text-xs"
          >
            <option value="all">All Priorities</option>
            {ISSUE_PRIORITIES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="sf-input px-2.5 py-1.5 text-xs"
          >
            <option value="all">All Types</option>
            {ISSUE_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 text-xs"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {BOARD_COLUMNS.map((col) => {
          const colIssues = filteredIssues.filter((i) => i.status === col.id);
          const colPoints = colIssues.reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
          const wipLimit = activeProject?.wipLimits?.[col.id] ?? 99;
          const isOverWip = wipLimit < 99 && colIssues.length > wipLimit;
          const isDropTarget = dragOverColumn === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                if (!can('editIssue')) return;
                e.preventDefault();
                setDragOverColumn(col.id);
              }}
              onDragLeave={() => {
                if (dragOverColumn === col.id) setDragOverColumn(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverColumn(null);
                if (!can('editIssue')) return;
                const issueId = e.dataTransfer.getData('text/plain');
                if (issueId) handleStatusMove(issueId, col.id);
              }}
              className={`flex flex-col rounded-2xl border p-3 transition-all min-h-[420px] ${
                isDropTarget
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]/25'
                  : 'border-line bg-subtle/60'
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between gap-2 px-1 pb-3">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                    {col.label}
                  </h3>
                  <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-mono font-semibold text-ink-muted tabular-nums">
                    {colIssues.length}
                    {wipLimit < 99 ? `/${wipLimit}` : ''}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                    {colPoints} pts
                  </span>
                  {can('createIssue') && (
                    <button
                      type="button"
                      onClick={() =>
                        openCreateIssueModal({
                          status: col.id,
                          sprintId: selectedSprintId !== 'all' ? selectedSprintId : activeSprint?.id,
                        })
                      }
                      className="rounded-lg p-1 text-ink-muted hover:bg-surface hover:text-accent transition-colors"
                      title={`Add issue to ${col.label}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {isOverWip && (
                <div className="mb-2.5 flex items-center gap-1.5 rounded-xl border sf-badge-taupe px-2.5 py-1.5 text-[11px] font-medium">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  WIP limit exceeded ({colIssues.length}/{wipLimit})
                </div>
              )}

              {/* Cards */}
              <div className="flex-1 space-y-2.5">
                {colIssues.length === 0 ? (
                  <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] text-xs text-ink-muted">
                    Drop issues here
                  </div>
                ) : (
                  colIssues.map((issue) => (
                    <IssueCard
                      key={issue.id}
                      issue={issue}
                      onQuickStatusChange={handleStatusMove}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
