import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bug,
  CheckCircle2,
  Circle,
  Clock,
  Layers,
  Minus,
  Palette,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { LABEL_MAP, PRIORITY_MAP, ROLE_MAP, STATUS_MAP, TYPE_MAP } from '../../utils/constants';

export function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || STATUS_MAP.backlog;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${cfg.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ priority, compact = false }) {
  const cfg = PRIORITY_MAP[priority] || PRIORITY_MAP.medium;
  const Icon =
    priority === 'urgent' ? AlertCircle
    : priority === 'high' ? ArrowUp
    : priority === 'low' ? ArrowDown
    : Minus;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold ${cfg.badge}`}
      title={`Priority: ${cfg.label}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {!compact && <span>{cfg.label}</span>}
    </span>
  );
}

export function TypeBadge({ type, compact = false }) {
  const cfg = TYPE_MAP[type] || TYPE_MAP.feature;
  const Icon =
    type === 'bug' ? Bug
    : type === 'tech_debt' ? Wrench
    : type === 'design' ? Palette
    : Sparkles;

  return (
    <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold ${cfg.badge}`}>
      <Icon className="h-3 w-3 shrink-0" />
      {!compact && <span>{cfg.label}</span>}
    </span>
  );
}

export function RoleBadge({ role }) {
  const cfg = ROLE_MAP[role] || ROLE_MAP.member;
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${cfg.badge}`}>
      {cfg.label}
    </span>
  );
}

export function IssueLabelChip({ labelId }) {
  const cfg = LABEL_MAP[labelId];
  if (!cfg) return null;
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium ${cfg.color}`}>
      {cfg.name}
    </span>
  );
}

export function StatusIcon({ status, className = 'h-4 w-4' }) {
  if (status === 'done')        return <CheckCircle2 className={`${className} sf-text-slate`} />;
  if (status === 'in_progress') return <Clock        className={`${className} sf-text-taupe`} />;
  if (status === 'in_review')   return <Layers       className={`${className} sf-text-crimson`} />;
  if (status === 'todo')        return <Circle       className={`${className} sf-text-linen`} />;
  return                               <Circle       className={`${className} sf-text-grey`} />;
}
