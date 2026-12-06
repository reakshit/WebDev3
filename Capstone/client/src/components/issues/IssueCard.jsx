import { Calendar, CheckSquare, MessageSquare } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { formatShortDate } from '../../utils/formatters';
import { Avatar } from '../ui/Avatar';
import { IssueLabelChip, PriorityBadge, TypeBadge } from '../ui/Badge';

const STATUS_LEFT_BORDER = {
  backlog: 'sf-border-l-grey',
  todo: 'sf-border-l-linen',
  in_progress: 'sf-border-l-taupe',
  in_review: 'sf-border-l-crimson',
  done: 'sf-border-l-slate',
};

export function IssueCard({ issue, onDragStart, onQuickStatusChange }) {
  const { membersById, setSelectedIssueId, can } = useWorkspace();
  const assignee = membersById[issue.assigneeId];
  const subtasks = issue.subtasks || [];
  const completedSubtasks = subtasks.filter((s) => s.completed).length;
  const commentCount = (issue.comments || []).length;
  const editable = can('editIssue');
  const leftBorderClass = STATUS_LEFT_BORDER[issue.status] || STATUS_LEFT_BORDER.backlog;

  return (
    <div
      draggable={editable}
      onDragStart={(e) => {
        if (!editable) return;
        e.dataTransfer.setData('text/plain', issue.id);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart?.(issue.id);
      }}
      onClick={() => setSelectedIssueId(issue.id)}
      className={`group rounded-xl border border-line border-l-[3px] ${leftBorderClass} bg-surface p-3.5 shadow-xs hover:border-[var(--border-strong)] hover:shadow-md hover:-translate-y-px cursor-pointer transition-all duration-150`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-mono text-[11px] font-bold text-ink-muted">
            {issue.key}
          </span>
          <TypeBadge type={issue.type} compact />
        </div>
        <PriorityBadge priority={issue.priority} compact />
      </div>

      {/* Title */}
      <h4 className="text-sm font-semibold leading-snug text-ink group-hover:text-accent transition-colors line-clamp-2">
        {issue.title}
      </h4>

      {/* Labels */}
      {issue.labels?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {issue.labels.slice(0, 3).map((labelId) => (
            <IssueLabelChip key={labelId} labelId={labelId} />
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] text-ink-muted tabular-nums">
          {subtasks.length > 0 && (
            <span
              className={`inline-flex items-center gap-1 ${completedSubtasks === subtasks.length ? 'sf-text-slate font-semibold' : ''}`}
              title="Subtasks"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              {completedSubtasks}/{subtasks.length}
            </span>
          )}
          {commentCount > 0 && (
            <span className="inline-flex items-center gap-1" title="Comments">
              <MessageSquare className="h-3.5 w-3.5" />
              {commentCount}
            </span>
          )}
          {issue.dueDate && (
            <span className="inline-flex items-center gap-1" title="Due">
              <Calendar className="h-3 w-3" />
              {formatShortDate(issue.dueDate)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-bold text-ink-muted tabular-nums">
            {issue.storyPoints}pt
          </span>
          <Avatar member={assignee} size="xs" />
        </div>
      </div>

      {/* Accessible quick-move */}
      {editable && onQuickStatusChange && (
        <div
          className="mt-2 hidden group-hover:flex items-center justify-end"
          onClick={(e) => e.stopPropagation()}
        >
          <select
            aria-label={`Change status for ${issue.key}`}
            value={issue.status}
            onChange={(e) => onQuickStatusChange(issue.id, e.target.value)}
            className="sf-input px-2 py-0.5 text-[11px] text-ink-muted"
          >
            <option value="todo">→ To Do</option>
            <option value="in_progress">→ In Progress</option>
            <option value="in_review">→ In Review</option>
            <option value="done">→ Done</option>
          </select>
        </div>
      )}
    </div>
  );
}
