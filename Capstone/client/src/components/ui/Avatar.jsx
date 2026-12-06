import { getInitials } from '../../utils/formatters';

const SIZE_CLASSES = {
  xs: 'h-5 w-5 text-[10px]',
  sm: 'h-7 w-7 text-xs',
  md: 'h-8 w-8 text-xs',
  lg: 'h-10 w-10 text-sm',
};

const VALID_AVATAR_CLASSES = new Set([
  'sf-avatar-crimson',
  'sf-avatar-slate',
  'sf-avatar-taupe',
  'sf-avatar-grey',
  'sf-avatar-deep',
]);

function resolveAvatarClass(avatarColor) {
  if (typeof avatarColor === 'string' && VALID_AVATAR_CLASSES.has(avatarColor)) {
    return avatarColor;
  }
  return 'sf-avatar-crimson';
}

export function Avatar({ member, size = 'sm', className = '' }) {
  if (!member) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full border border-dashed border-[var(--border-strong)] bg-subtle text-ink-muted font-medium shrink-0 ${SIZE_CLASSES[size]} ${className}`}
        title="Unassigned"
      >
        ?
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full ${resolveAvatarClass(member.avatarColor)} font-semibold shrink-0 ring-2 ring-[var(--bg-card)] ${SIZE_CLASSES[size]} ${className}`}
      title={`${member.name} (${member.role})`}
    >
      {getInitials(member.name)}
    </span>
  );
}

export function AvatarGroup({ members = [], max = 4 }) {
  const visible = members.slice(0, max);
  const overflow = members.length - visible.length;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((m) => (
        <Avatar key={m.id} member={m} size="sm" />
      ))}
      {overflow > 0 && (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-subtle text-[11px] font-semibold text-ink ring-2 ring-[var(--bg-card)] border border-line">
          +{overflow}
        </span>
      )}
    </div>
  );
}
