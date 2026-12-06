import { useMemo, useState } from 'react';
import { Check, Lock, Mail, Search, Shield, Trash2, UserPlus, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { PERMISSION_LABELS, ROLE_PERMISSIONS, WORKSPACE_ROLES } from '../utils/constants';
import { formatShortDate } from '../utils/formatters';
import { Avatar } from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export function TeamPage() {
  const {
    state,
    currentUser,
    inviteMember,
    updateMemberRole,
    removeMember,
    can,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [inviteOpen, setInviteOpen] = useState(false);

  // Invite form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [title, setTitle] = useState('');
  const [capacityPoints, setCapacityPoints] = useState(18);

  const canManageTeam = can('manageTeam');

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.members.filter((m) => {
      if (roleFilter !== 'all' && m.role !== roleFilter) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.email.toLowerCase().includes(q) &&
        !(m.title || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.members, search, roleFilter]);

  const handleInvite = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const created = inviteMember({ name, email, role, title, capacityPoints });
    if (created) {
      setName('');
      setEmail('');
      setTitle('');
      setRole('member');
      setCapacityPoints(18);
      setInviteOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">
            Team Directory &amp; Access Control
          </h2>
          <p className="text-xs text-ink-muted">
            Manage workspace members, sprint capacity, and Role-Based Access Control (RBAC).
          </p>
        </div>

        <button
          type="button"
          disabled={!canManageTeam}
          onClick={() => setInviteOpen(true)}
          className="btn-accent inline-flex items-center gap-1.5 px-3.5 py-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          title={canManageTeam ? 'Invite a new teammate' : 'Requires Admin or Project Lead role'}
        >
          <UserPlus className="h-3.5 w-3.5" />
          Invite Member
        </button>
      </div>

      {!canManageTeam && (
        <div className="flex items-center gap-2.5 rounded-xl border sf-badge-taupe px-4 py-3 text-xs">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            You are currently viewing as <strong>{currentUser?.role?.toUpperCase()}</strong>. Switch to
            Admin or Lead in the sidebar RBAC switcher to invite members or edit roles.
          </span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team by name, email, or job title..."
            className="sf-input w-full pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="sf-input px-3 py-2 text-xs"
        >
          <option value="all">All Roles ({state.members.length})</option>
          {WORKSPACE_ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* Member Table */}
      <div className="sf-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-subtle text-ink-muted uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3 font-semibold">Member</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold text-right">Assigned Issues</th>
                <th className="px-4 py-3 font-semibold text-right">Capacity</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-def">
              {filteredMembers.map((member) => {
                const assignedCount = state.issues.filter((i) => i.assigneeId === member.id).length;
                const isSelf = member.id === currentUser?.id;

                return (
                  <tr key={member.id} className="hover:bg-subtle/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar member={member} size="md" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-ink">
                              {member.name}
                            </span>
                            {isSelf && (
                              <span className="rounded border sf-badge-crimson px-1.5 py-0.5 text-[10px] font-semibold">
                                You
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-ink-muted">
                            {member.title} · {member.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          member.status === 'active'
                            ? 'sf-badge-slate'
                            : 'sf-badge-taupe'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            member.status === 'active' ? 'sf-dot-slate' : 'sf-dot-taupe'
                          }`}
                        />
                        {member.status === 'active' ? 'Active' : 'Invited'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {canManageTeam && !isSelf ? (
                        <select
                          aria-label={`Role for ${member.name}`}
                          value={member.role}
                          onChange={(e) => updateMemberRole(member.id, e.target.value)}
                          className="sf-input px-2.5 py-1 text-xs"
                        >
                          {WORKSPACE_ROLES.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <RoleBadge role={member.role} />
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-ink">
                      {assignedCount}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-ink">
                      {member.capacityPoints} pts
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted">
                      {formatShortDate(member.joinedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {canManageTeam && !isSelf ? (
                        <button
                          type="button"
                          onClick={() => removeMember(member.id)}
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-[var(--accent-soft)] hover:text-accent transition-colors"
                          title={`Remove ${member.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* RBAC Permissions Matrix */}
      <div className="sf-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line px-5 py-4">
          <Shield className="h-4 w-4 text-accent" />
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Role-Based Access Control (RBAC) Matrix
            </h3>
            <p className="text-xs text-ink-muted">
              Permissions enforced across UI actions and mapped directly to Express middleware guards.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-subtle text-ink-muted uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3 font-semibold">Capability</th>
                {WORKSPACE_ROLES.map((r) => (
                  <th key={r.id} className="px-4 py-3 font-semibold text-center">
                    {r.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-def">
              {PERMISSION_LABELS.map((perm) => (
                <tr key={perm.key} className="hover:bg-subtle/40 transition-colors">
                  <td className="px-5 py-2.5 text-ink font-medium">
                    {perm.label}
                  </td>
                  {WORKSPACE_ROLES.map((r) => {
                    const allowed = ROLE_PERMISSIONS[r.id]?.[perm.key];
                    return (
                      <td key={r.id} className="px-4 py-2.5 text-center">
                        {allowed ? (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border sf-badge-slate">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-subtle text-ink-muted">
                            <X className="h-3 w-3" />
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Team Member"
        subtitle="Add an engineer, designer, or stakeholder to your workspace"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priya Sharma"
                className="sf-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Work Email *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@novastack.dev"
                  className="sf-input w-full pl-8 pr-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="sf-input w-full px-3 py-2 text-xs"
              >
                {WORKSPACE_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Job Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Backend Engineer"
                className="sf-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Sprint Capacity (pts)
              </label>
              <input
                type="number"
                min="0"
                max="60"
                value={capacityPoints}
                onChange={(e) => setCapacityPoints(Number(e.target.value))}
                className="sf-input w-full px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="btn-ghost px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-accent px-4 py-2 text-xs"
            >
              Send Invitation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
