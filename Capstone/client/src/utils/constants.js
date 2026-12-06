export const ISSUE_STATUSES = [
  {
    id: 'backlog',
    label: 'Backlog',
    shortLabel: 'Backlog',
    color: 'sf-text-grey',
    dot: 'sf-dot-grey',
    badge: 'sf-badge-grey',
    barClass: 'sf-dot-grey',
  },
  {
    id: 'todo',
    label: 'To Do',
    shortLabel: 'To Do',
    color: 'sf-text-linen',
    dot: 'sf-dot-linen',
    badge: 'sf-badge-linen',
    barClass: 'sf-dot-linen',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    shortLabel: 'In Progress',
    color: 'sf-text-taupe',
    dot: 'sf-dot-taupe',
    badge: 'sf-badge-taupe',
    barClass: 'sf-dot-taupe',
  },
  {
    id: 'in_review',
    label: 'In Review',
    shortLabel: 'Review',
    color: 'sf-text-crimson',
    dot: 'sf-dot-crimson',
    badge: 'sf-badge-crimson',
    barClass: 'sf-dot-crimson',
  },
  {
    id: 'done',
    label: 'Done',
    shortLabel: 'Done',
    color: 'sf-text-slate',
    dot: 'sf-dot-slate',
    badge: 'sf-badge-slate',
    barClass: 'sf-dot-slate',
  },
];

export const BOARD_COLUMNS = ISSUE_STATUSES.filter((s) => s.id !== 'backlog');

export const STATUS_MAP = Object.fromEntries(ISSUE_STATUSES.map((s) => [s.id, s]));

export const ISSUE_PRIORITIES = [
  {
    id: 'urgent',
    label: 'Urgent',
    badge: 'sf-badge-urgent',
    dot: 'sf-dot-crimson',
    barClass: 'sf-dot-crimson',
    order: 0,
  },
  {
    id: 'high',
    label: 'High',
    badge: 'sf-badge-taupe',
    dot: 'sf-dot-taupe',
    barClass: 'sf-dot-taupe',
    order: 1,
  },
  {
    id: 'medium',
    label: 'Medium',
    badge: 'sf-badge-slate',
    dot: 'sf-dot-slate',
    barClass: 'sf-dot-slate',
    order: 2,
  },
  {
    id: 'low',
    label: 'Low',
    badge: 'sf-badge-grey',
    dot: 'sf-dot-grey',
    barClass: 'sf-dot-grey',
    order: 3,
  },
];

export const PRIORITY_MAP = Object.fromEntries(ISSUE_PRIORITIES.map((p) => [p.id, p]));

export const ISSUE_TYPES = [
  {
    id: 'feature',
    label: 'Feature',
    badge: 'sf-badge-slate',
    barClass: 'sf-dot-slate',
  },
  {
    id: 'bug',
    label: 'Bug',
    badge: 'sf-badge-crimson',
    barClass: 'sf-dot-crimson',
  },
  {
    id: 'tech_debt',
    label: 'Tech Debt',
    badge: 'sf-badge-grey',
    barClass: 'sf-dot-grey',
  },
  {
    id: 'design',
    label: 'Design',
    badge: 'sf-badge-taupe',
    barClass: 'sf-dot-taupe',
  },
];

export const TYPE_MAP = Object.fromEntries(ISSUE_TYPES.map((t) => [t.id, t]));

export const AVAILABLE_LABELS = [
  { id: 'frontend', name: 'Frontend', color: 'sf-chip-slate' },
  { id: 'backend', name: 'Backend', color: 'sf-chip-grey' },
  { id: 'api', name: 'API', color: 'sf-chip-taupe' },
  { id: 'auth', name: 'Auth & Security', color: 'sf-chip-crimson' },
  { id: 'ux', name: 'UX Polish', color: 'sf-chip-linen' },
  { id: 'performance', name: 'Performance', color: 'sf-chip-taupe' },
];

export const LABEL_MAP = Object.fromEntries(AVAILABLE_LABELS.map((l) => [l.id, l]));

export const STORY_POINT_OPTIONS = [1, 2, 3, 5, 8, 13];

export const WORKSPACE_ROLES = [
  {
    id: 'admin',
    label: 'Admin',
    description: 'Full control over workspace, projects, sprints, team roles, and billing/API settings.',
    badge: 'sf-badge-crimson',
  },
  {
    id: 'lead',
    label: 'Project Lead',
    description: 'Can create/start/complete sprints, manage projects, triage issues, and invite members.',
    badge: 'sf-badge-taupe',
  },
  {
    id: 'member',
    label: 'Developer',
    description: 'Can create, update, move, and comment on issues and manage subtasks across sprints.',
    badge: 'sf-badge-slate',
  },
  {
    id: 'viewer',
    label: 'Viewer',
    description: 'Read-only access to boards, backlog, and analytics. Can post comments on issues.',
    badge: 'sf-badge-grey',
  },
];

export const ROLE_MAP = Object.fromEntries(WORKSPACE_ROLES.map((r) => [r.id, r]));

export const PROJECT_COLORS = [
  'sf-proj-crimson',
  'sf-proj-slate',
  'sf-proj-taupe',
  'sf-proj-grey',
  'sf-proj-deep',
  'sf-proj-linen',
];

export const ROLE_PERMISSIONS = {
  admin: {
    manageWorkspace: true,
    manageProjects: true,
    manageSprints: true,
    manageTeam: true,
    createIssue: true,
    editIssue: true,
    deleteIssue: true,
    commentIssue: true,
    exportReports: true,
  },
  lead: {
    manageWorkspace: false,
    manageProjects: true,
    manageSprints: true,
    manageTeam: true,
    createIssue: true,
    editIssue: true,
    deleteIssue: true,
    commentIssue: true,
    exportReports: true,
  },
  member: {
    manageWorkspace: false,
    manageProjects: false,
    manageSprints: false,
    manageTeam: false,
    createIssue: true,
    editIssue: true,
    deleteIssue: false,
    commentIssue: true,
    exportReports: true,
  },
  viewer: {
    manageWorkspace: false,
    manageProjects: false,
    manageSprints: false,
    manageTeam: false,
    createIssue: false,
    editIssue: false,
    deleteIssue: false,
    commentIssue: true,
    exportReports: false,
  },
};

export const PERMISSION_LABELS = [
  { key: 'createIssue', label: 'Create & assign issues' },
  { key: 'editIssue', label: 'Edit issue details & move Kanban cards' },
  { key: 'deleteIssue', label: 'Delete issues permanently' },
  { key: 'commentIssue', label: 'Post comments & collaborate' },
  { key: 'manageSprints', label: 'Create, start, and complete sprints' },
  { key: 'manageProjects', label: 'Create projects & edit WIP limits' },
  { key: 'manageTeam', label: 'Invite members & modify team roles' },
  { key: 'manageWorkspace', label: 'Manage API integration & workspace settings' },
  { key: 'exportReports', label: 'Export sprint analytics CSV reports' },
];
