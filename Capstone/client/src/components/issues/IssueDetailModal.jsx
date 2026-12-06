import { useEffect, useState } from 'react';
import {
  CheckSquare,
  MessageSquare,
  Plus,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  AVAILABLE_LABELS,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  STORY_POINT_OPTIONS,
} from '../../utils/constants';
import { formatDateTime, formatRelativeTime } from '../../utils/formatters';
import { Avatar } from '../ui/Avatar';
import { IssueLabelChip, PriorityBadge, StatusBadge, TypeBadge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

export function IssueDetailModal() {
  const {
    selectedIssue,
    setSelectedIssueId,
    state,
    membersById,
    updateIssue,
    deleteIssue,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    addComment,
    can,
  } = useWorkspace();

  const [titleDraft, setTitleDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [subtaskText, setSubtaskText] = useState('');
  const [commentText, setCommentText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!selectedIssue) return;
    setTitleDraft(selectedIssue.title);
    setDescDraft(selectedIssue.description || '');
    setSubtaskText('');
    setCommentText('');
    setConfirmDelete(false);
  }, [selectedIssue]);

  if (!selectedIssue) return null;

  const editable = can('editIssue');
  const deletable = can('deleteIssue');
  const project = state.projects.find((p) => p.id === selectedIssue.projectId);
  const projectSprints = state.sprints.filter(
    (s) => s.projectId === selectedIssue.projectId && s.status !== 'completed'
  );
  const subtasks = selectedIssue.subtasks || [];
  const completedSubtasks = subtasks.filter((s) => s.completed).length;
  const subtaskPct = subtasks.length > 0 ? Math.round((completedSubtasks / subtasks.length) * 100) : 0;

  const commitTitle = () => {
    if (!editable) return;
    if (titleDraft.trim() && titleDraft.trim() !== selectedIssue.title) {
      updateIssue(selectedIssue.id, { title: titleDraft.trim() });
    }
  };

  const commitDescription = () => {
    if (!editable) return;
    if (descDraft !== (selectedIssue.description || '')) {
      updateIssue(selectedIssue.id, { description: descDraft });
    }
  };

  const toggleLabel = (lblId) => {
    if (!editable) return;
    const current = selectedIssue.labels || [];
    const next = current.includes(lblId)
      ? current.filter((l) => l !== lblId)
      : [...current, lblId];
    updateIssue(selectedIssue.id, { labels: next });
  };

  return (
    <Modal
      open={Boolean(selectedIssue)}
      onClose={() => setSelectedIssueId(null)}
      maxWidth="max-w-4xl"
      title={
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold sf-badge-crimson border px-2 py-0.5 rounded-md">
            {selectedIssue.key}
          </span>
          <TypeBadge type={selectedIssue.type} />
          <StatusBadge status={selectedIssue.status} />
          <PriorityBadge priority={selectedIssue.priority} />
          <span className="text-xs font-normal text-ink-muted">in {project?.name}</span>
        </span>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Main Content */}
        <div className="lg:col-span-2 space-y-5">
          {/* Editable Title */}
          <div>
            <input
              type="text"
              value={titleDraft}
              readOnly={!editable}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              className="w-full rounded-xl border border-transparent hover:border-line focus:border-[var(--accent)] bg-transparent px-2 py-1.5 text-lg font-bold text-ink focus:outline-none transition-colors"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Description
            </label>
            <textarea
              rows={4}
              value={descDraft}
              readOnly={!editable}
              onChange={(e) => setDescDraft(e.target.value)}
              onBlur={commitDescription}
              placeholder="Add acceptance criteria, reproduction steps, or context..."
              className="sf-input w-full px-3.5 py-2.5 text-sm bg-subtle/40"
            />
          </div>

          {/* Subtasks Checklist */}
          <div className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-accent" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                  Subtasks ({completedSubtasks}/{subtasks.length})
                </h3>
              </div>
              {subtasks.length > 0 && (
                <span className="text-xs font-mono text-ink-muted tabular-nums">{subtaskPct}%</span>
              )}
            </div>

            {subtasks.length > 0 && (
              <div className="mb-3 h-1.5 w-full rounded-full bg-subtle overflow-hidden">
                <div
                  className="h-full rounded-full progress-fill transition-all duration-300"
                  style={{ width: `${subtaskPct}%` }}
                />
              </div>
            )}

            <div className="space-y-1.5">
              {subtasks.map((st) => (
                <div
                  key={st.id}
                  className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-subtle transition-colors"
                >
                  <button
                    type="button"
                    disabled={!editable}
                    onClick={() => toggleSubtask(selectedIssue.id, st.id)}
                    className="flex flex-1 items-center gap-2.5 text-left text-sm disabled:cursor-default"
                  >
                    {st.completed ? (
                      <CheckSquare className="h-4 w-4 sf-text-slate shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-ink-muted shrink-0" />
                    )}
                    <span
                      className={
                        st.completed
                          ? 'line-through text-ink-muted'
                          : 'text-ink'
                      }
                    >
                      {st.title}
                    </span>
                  </button>
                  {editable && (
                    <button
                      type="button"
                      onClick={() => deleteSubtask(selectedIssue.id, st.id)}
                      className="opacity-0 group-hover:opacity-100 text-ink-muted hover:text-accent transition-opacity"
                      aria-label="Remove subtask"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {editable && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!subtaskText.trim()) return;
                  addSubtask(selectedIssue.id, subtaskText);
                  setSubtaskText('');
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={subtaskText}
                  onChange={(e) => setSubtaskText(e.target.value)}
                  placeholder="Add a new checklist item..."
                  className="sf-input flex-1 px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="btn-ghost inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>
            )}
          </div>

          {/* Threaded Comments */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <MessageSquare className="h-4 w-4 text-ink-muted" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Activity & Comments ({(selectedIssue.comments || []).length})
              </h3>
            </div>

            <div className="space-y-3 mb-4">
              {(selectedIssue.comments || []).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] italic">No comments yet. Start the discussion below.</p>
              ) : (
                (selectedIssue.comments || []).map((cmt) => {
                  const author = membersById[cmt.authorId];
                  return (
                    <div
                      key={cmt.id}
                      className="flex gap-3 rounded-xl border border-line bg-subtle/50 p-3"
                    >
                      <Avatar member={author} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ink">
                            {author?.name || 'Team Member'}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {formatRelativeTime(cmt.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-ink-muted whitespace-pre-wrap">
                          {cmt.body}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentText.trim()) return;
                addComment(selectedIssue.id, commentText);
                setCommentText('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment or status update..."
                className="sf-input flex-1 px-3.5 py-2 text-xs"
              />
              <button
                type="submit"
                className="btn-accent inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              >
                <Send className="h-3.5 w-3.5" />
                Comment
              </button>
            </form>
          </div>
        </div>

        {/* Right Metadata Sidebar */}
        <div className="space-y-4 rounded-xl border border-line bg-subtle/50 p-4 h-fit">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Status
            </label>
            <select
              disabled={!editable}
              value={selectedIssue.status}
              onChange={(e) => updateIssue(selectedIssue.id, { status: e.target.value })}
              className="sf-input w-full px-2.5 py-1.5 text-xs disabled:opacity-60"
            >
              {ISSUE_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Priority
            </label>
            <select
              disabled={!editable}
              value={selectedIssue.priority}
              onChange={(e) => updateIssue(selectedIssue.id, { priority: e.target.value })}
              className="sf-input w-full px-2.5 py-1.5 text-xs disabled:opacity-60"
            >
              {ISSUE_PRIORITIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Issue Type
            </label>
            <select
              disabled={!editable}
              value={selectedIssue.type}
              onChange={(e) => updateIssue(selectedIssue.id, { type: e.target.value })}
              className="sf-input w-full px-2.5 py-1.5 text-xs disabled:opacity-60"
            >
              {ISSUE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Assignee
            </label>
            <select
              disabled={!editable}
              value={selectedIssue.assigneeId || ''}
              onChange={(e) =>
                updateIssue(selectedIssue.id, { assigneeId: e.target.value || null })
              }
              className="sf-input w-full px-2.5 py-1.5 text-xs disabled:opacity-60"
            >
              <option value="">Unassigned</option>
              {state.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Sprint
            </label>
            <select
              disabled={!editable}
              value={selectedIssue.sprintId || ''}
              onChange={(e) =>
                updateIssue(selectedIssue.id, {
                  sprintId: e.target.value || null,
                  status: e.target.value ? (selectedIssue.status === 'backlog' ? 'todo' : selectedIssue.status) : 'backlog',
                })
              }
              className="sf-input w-full px-2.5 py-1.5 text-xs disabled:opacity-60"
            >
              <option value="">Product Backlog</option>
              {projectSprints.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
                Points
              </label>
              <select
                disabled={!editable}
                value={selectedIssue.storyPoints}
                onChange={(e) =>
                  updateIssue(selectedIssue.id, { storyPoints: Number(e.target.value) })
                }
                className="sf-input w-full px-2 py-1.5 text-xs disabled:opacity-60"
              >
                {STORY_POINT_OPTIONS.map((pts) => (
                  <option key={pts} value={pts}>
                    {pts} pts
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
                Due Date
              </label>
              <input
                type="date"
                disabled={!editable}
                value={selectedIssue.dueDate || ''}
                onChange={(e) => updateIssue(selectedIssue.id, { dueDate: e.target.value })}
                className="sf-input w-full px-2 py-1.5 text-xs disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
              Labels
            </label>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_LABELS.map((lbl) => {
                const active = (selectedIssue.labels || []).includes(lbl.id);
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    disabled={!editable}
                    onClick={() => toggleLabel(lbl.id)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-medium border transition-all ${
                      active
                        ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/30'
                        : 'border-line opacity-60 hover:opacity-100'
                    }`}
                  >
                    <IssueLabelChip labelId={lbl.id} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-line pt-3 text-[11px] text-ink-muted space-y-1">
            <p>
              Reporter:{' '}
              <span className="font-medium text-ink">
                {membersById[selectedIssue.reporterId]?.name || 'System'}
              </span>
            </p>
            <p>Created: {formatDateTime(selectedIssue.createdAt)}</p>
            <p>Updated: {formatRelativeTime(selectedIssue.updatedAt)}</p>
          </div>

          {deletable && (
            <div className="border-t border-line pt-3">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border sf-badge-crimson px-3 py-1.5 text-xs font-medium hover:opacity-90 transition-opacity"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Issue
                </button>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold sf-text-crimson">
                    Permanently delete {selectedIssue.key}?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => deleteIssue(selectedIssue.id)}
                      className="btn-accent flex-1 px-2.5 py-1.5 text-xs"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="btn-ghost flex-1 px-2.5 py-1.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
