import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  AVAILABLE_LABELS,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  STORY_POINT_OPTIONS,
} from '../../utils/constants';
import { Modal } from '../ui/Modal';

export function CreateIssueModal() {
  const {
    createIssueState,
    closeCreateIssueModal,
    createIssue,
    activeProject,
    activeSprint,
    projectSprints,
    state,
  } = useWorkspace();

  const { open, defaults } = createIssueState;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('feature');
  const [priority, setPriority] = useState('medium');
  const [status, setStatus] = useState('todo');
  const [storyPoints, setStoryPoints] = useState(3);
  const [sprintId, setSprintId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [labels, setLabels] = useState([]);
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtasks, setSubtasks] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setDescription('');
    setType(defaults.type || 'feature');
    setPriority(defaults.priority || 'medium');
    setStatus(defaults.status || 'todo');
    setStoryPoints(defaults.storyPoints || 3);
    setSprintId(defaults.sprintId !== undefined ? defaults.sprintId || '' : activeSprint?.id || '');
    setAssigneeId(defaults.assigneeId || '');
    setDueDate('');
    setLabels([]);
    setSubtaskDraft('');
    setSubtasks([]);
    setError('');
  }, [open, defaults, activeSprint?.id]);

  const toggleLabel = (id) => {
    setLabels((prev) => (prev.includes(id) ? prev.filter((l) => l !== id) : [...prev, id]));
  };

  const handleAddSubtask = () => {
    if (!subtaskDraft.trim()) return;
    setSubtasks((prev) => [...prev, subtaskDraft.trim()]);
    setSubtaskDraft('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError('Please enter a descriptive issue title (at least 3 characters).');
      return;
    }
    createIssue({
      projectId: activeProject?.id,
      sprintId: sprintId || null,
      title,
      description,
      type,
      priority,
      status: sprintId ? status : 'backlog',
      storyPoints,
      assigneeId: assigneeId || null,
      dueDate,
      labels,
      subtasks,
    });
    closeCreateIssueModal();
  };

  return (
    <Modal
      open={open}
      onClose={closeCreateIssueModal}
      title="Create New Issue"
      subtitle={`Project: ${activeProject?.name} (${activeProject?.key})`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border sf-badge-crimson px-3 py-2 text-xs font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-ink mb-1">
            Issue Title *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Add optimistic drag-and-drop reordering on Kanban"
            className="sf-input w-full px-3.5 py-2 text-sm"
            autoFocus
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Acceptance criteria, edge cases, or implementation notes..."
            className="sf-input w-full px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="sf-input w-full px-3 py-2 text-xs"
            >
              {ISSUE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="sf-input w-full px-3 py-2 text-xs"
            >
              {ISSUE_PRIORITIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Story Points
            </label>
            <select
              value={storyPoints}
              onChange={(e) => setStoryPoints(Number(e.target.value))}
              className="sf-input w-full px-3 py-2 text-xs"
            >
              {STORY_POINT_OPTIONS.map((pts) => (
                <option key={pts} value={pts}>
                  {pts} pts
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Sprint
            </label>
            <select
              value={sprintId}
              onChange={(e) => setSprintId(e.target.value)}
              className="sf-input w-full px-3 py-2 text-xs"
            >
              <option value="">Product Backlog</option>
              {projectSprints
                .filter((s) => s.status !== 'completed')
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.status})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Initial Status
            </label>
            <select
              value={sprintId ? status : 'backlog'}
              onChange={(e) => setStatus(e.target.value)}
              disabled={!sprintId}
              className="sf-input w-full px-3 py-2 text-xs disabled:opacity-60"
            >
              {ISSUE_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Assignee
            </label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="sf-input w-full px-3 py-2 text-xs"
            >
              <option value="">Unassigned</option>
              {state.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="sf-input w-full px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Labels
            </label>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {AVAILABLE_LABELS.map((lbl) => {
                const selected = labels.includes(lbl.id);
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => toggleLabel(lbl.id)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-medium border transition-all ${
                      selected
                        ? 'sf-badge-crimson'
                        : 'border-line text-ink-muted hover:bg-subtle hover:text-ink'
                    }`}
                  >
                    {lbl.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Subtasks Builder */}
        <div>
          <label className="block text-xs font-semibold text-ink mb-1">
            Subtasks Checklist
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={subtaskDraft}
              onChange={(e) => setSubtaskDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubtask();
                }
              }}
              placeholder="Add a subtask and press Enter..."
              className="sf-input flex-1 px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={handleAddSubtask}
              className="btn-ghost inline-flex items-center gap-1 px-3 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
          {subtasks.length > 0 && (
            <ul className="mt-2 space-y-1">
              {subtasks.map((st, idx) => (
                <li
                  key={`${st}-${idx}`}
                  className="flex items-center justify-between rounded-lg bg-subtle px-3 py-1.5 text-xs text-ink"
                >
                  <span>{st}</span>
                  <button
                    type="button"
                    onClick={() => setSubtasks((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-ink-muted hover:text-accent transition-colors"
                    aria-label="Remove subtask"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
          <button
            type="button"
            onClick={closeCreateIssueModal}
            className="btn-ghost px-4 py-2 text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-accent px-4 py-2 text-xs shadow-sm"
          >
            Create Issue
          </button>
        </div>
      </form>
    </Modal>
  );
}
