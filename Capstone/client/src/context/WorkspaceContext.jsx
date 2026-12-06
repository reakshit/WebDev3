import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialSeedData } from '../data/seedData';
import { PROJECT_COLORS, ROLE_PERMISSIONS } from '../utils/constants';
import { getApiConfig, saveApiConfig, setAuthToken } from '../services/apiClient';

const WorkspaceContext = createContext(null);

const WORKSPACE_STORAGE_KEY = 'sprintforge_workspace_v1';
const AUTH_SESSION_KEY = 'sprintforge_session_v1';

const AVATAR_COLORS = [
  'sf-avatar-crimson',
  'sf-avatar-slate',
  'sf-avatar-taupe',
  'sf-avatar-grey',
  'sf-avatar-deep',
];

const DEFAULT_MEMBER_AVATARS = {
  'usr-1': 'sf-avatar-crimson',
  'usr-2': 'sf-avatar-slate',
  'usr-3': 'sf-avatar-taupe',
  'usr-4': 'sf-avatar-grey',
  'usr-5': 'sf-avatar-deep',
};

const DEFAULT_PROJECT_COLORS = {
  'proj-sf': 'sf-proj-crimson',
  'proj-nx': 'sf-proj-slate',
  'proj-ds': 'sf-proj-taupe',
};

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function normalizeWorkspaceState(parsed) {
  if (!isPlainObject(parsed)) {
    return createInitialSeedData();
  }

  let seed = null;
  const getSeed = () => {
    if (!seed) seed = createInitialSeedData();
    return seed;
  };

  const rawMembers = Array.isArray(parsed.members) ? parsed.members.filter(isPlainObject) : [];
  const members =
    rawMembers.length > 0
      ? rawMembers.map((m, idx) => {
          const isValid = typeof m.avatarColor === 'string' && AVATAR_COLORS.includes(m.avatarColor);
          const defaultColor =
            typeof m.id === 'string' && Object.prototype.hasOwnProperty.call(DEFAULT_MEMBER_AVATARS, m.id)
              ? DEFAULT_MEMBER_AVATARS[m.id]
              : null;
          const mapped =
            defaultColor ||
            AVATAR_COLORS[(typeof m.avatarColor === 'string' ? hashString(m.avatarColor) : idx) % AVATAR_COLORS.length];
          return {
            ...m,
            avatarColor: isValid ? m.avatarColor : mapped,
          };
        })
      : getSeed().members;

  const rawProjects = Array.isArray(parsed.projects) ? parsed.projects.filter(isPlainObject) : [];
  const projects =
    rawProjects.length > 0
      ? rawProjects.map((p, idx) => {
          const isValid = typeof p.color === 'string' && PROJECT_COLORS.includes(p.color);
          const defaultColor =
            typeof p.id === 'string' && Object.prototype.hasOwnProperty.call(DEFAULT_PROJECT_COLORS, p.id)
              ? DEFAULT_PROJECT_COLORS[p.id]
              : null;
          const mapped =
            defaultColor ||
            PROJECT_COLORS[(typeof p.color === 'string' ? hashString(p.color) : idx) % PROJECT_COLORS.length];
          return {
            ...p,
            color: isValid ? p.color : mapped,
          };
        })
      : getSeed().projects;

  const issues = Array.isArray(parsed.issues) ? parsed.issues.filter(isPlainObject) : getSeed().issues;
  const sprints = Array.isArray(parsed.sprints) ? parsed.sprints.filter(isPlainObject) : getSeed().sprints;
  const notifications = Array.isArray(parsed.notifications)
    ? parsed.notifications.filter(isPlainObject)
    : getSeed().notifications;
  const activities = Array.isArray(parsed.activities)
    ? parsed.activities.filter(isPlainObject)
    : getSeed().activities;

  const workspaceName =
    typeof parsed.workspaceName === 'string' && parsed.workspaceName.trim()
      ? parsed.workspaceName
      : getSeed().workspaceName;

  const currentUserId = members.some((m) => m.id === parsed.currentUserId)
    ? parsed.currentUserId
    : members[0].id;

  const activeProjectId = projects.some((p) => p.id === parsed.activeProjectId)
    ? parsed.activeProjectId
    : projects[0].id;

  return {
    ...parsed,
    workspaceName,
    currentUserId,
    activeProjectId,
    members,
    projects,
    sprints,
    issues,
    notifications,
    activities,
  };
}

function loadInitialWorkspace() {
  try {
    const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        isPlainObject(parsed) &&
        Array.isArray(parsed.projects) &&
        parsed.projects.length > 0 &&
        Array.isArray(parsed.members) &&
        parsed.members.length > 0 &&
        Array.isArray(parsed.issues)
      ) {
        return normalizeWorkspaceState(parsed);
      }
    }
  } catch {
    // Fallback to clean seed data if stored payload is malformed
  }
  return createInitialSeedData();
}

export function WorkspaceProvider({ children }) {
  const [state, setState] = useState(loadInitialWorkspace);
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => localStorage.getItem(AUTH_SESSION_KEY) === 'true'
  );
  const [apiConfig, setApiConfigState] = useState(getApiConfig);
  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [createIssueState, setCreateIssueState] = useState({ open: false, defaults: {} });
  const [commandOpen, setCommandOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try {
      localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in constrained environments
    }
  }, [state]);

  useEffect(() => {
    localStorage.setItem(AUTH_SESSION_KEY, String(isAuthenticated));
  }, [isAuthenticated]);

  const pushToast = useCallback((message, type = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUser = useMemo(() => {
    return state.members.find((m) => m.id === state.currentUserId) || state.members[0];
  }, [state.members, state.currentUserId]);

  const activeProject = useMemo(() => {
    return state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0];
  }, [state.projects, state.activeProjectId]);

  const membersById = useMemo(
    () => Object.fromEntries(state.members.map((m) => [m.id, m])),
    [state.members]
  );

  const projectSprints = useMemo(
    () => state.sprints.filter((s) => s.projectId === activeProject?.id),
    [state.sprints, activeProject?.id]
  );

  const projectIssues = useMemo(
    () => state.issues.filter((i) => i.projectId === activeProject?.id),
    [state.issues, activeProject?.id]
  );

  const activeSprint = useMemo(
    () => projectSprints.find((s) => s.status === 'active') || null,
    [projectSprints]
  );

  const selectedIssue = useMemo(
    () => state.issues.find((i) => i.id === selectedIssueId) || null,
    [state.issues, selectedIssueId]
  );

  const can = useCallback(
    (permissionKey) => {
      const role = currentUser?.role || 'viewer';
      return Boolean(ROLE_PERMISSIONS[role]?.[permissionKey]);
    },
    [currentUser?.role]
  );

  const logActivity = useCallback((prev, actorId, action, target) => {
    const entry = {
      id: `act-${Date.now()}`,
      actorId,
      action,
      target,
      createdAt: new Date().toISOString(),
    };
    return [entry, ...(prev.activities || [])].slice(0, 25);
  }, []);

  // Auth actions
  const login = useCallback(
    ({ email }) => {
      const matched =
        state.members.find((m) => m.email.toLowerCase() === email.trim().toLowerCase()) ||
        state.members[0];
      setState((prev) => ({ ...prev, currentUserId: matched.id }));
      setIsAuthenticated(true);
      setAuthToken('demo-jwt-token');
      pushToast(`Welcome back, ${matched.name}`);
      return matched;
    },
    [state.members, pushToast]
  );

  const register = useCallback(
    ({ name, email, workspaceName }) => {
      const newMember = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role: 'admin',
        title: 'Workspace Founder',
        avatarColor: AVATAR_COLORS[0],
        capacityPoints: 20,
        status: 'active',
        joinedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        workspaceName: workspaceName?.trim() || prev.workspaceName,
        members: [newMember, ...prev.members],
        currentUserId: newMember.id,
      }));
      setIsAuthenticated(true);
      setAuthToken('demo-jwt-token');
      pushToast(`Workspace "${workspaceName?.trim() || state.workspaceName}" ready!`);
      return newMember;
    },
    [state.workspaceName, pushToast]
  );

  const loginAsDemo = useCallback(
    (role = 'admin') => {
      const matched = state.members.find((m) => m.role === role) || state.members[0];
      setState((prev) => ({ ...prev, currentUserId: matched.id }));
      setIsAuthenticated(true);
      setAuthToken(`demo-${role}-jwt`);
      pushToast(`Signed in as ${matched.name} (${role.toUpperCase()})`);
    },
    [state.members, pushToast]
  );

  const switchDemoRole = useCallback(
    (role) => {
      const matched = state.members.find((m) => m.role === role);
      if (!matched) return;
      setState((prev) => ({ ...prev, currentUserId: matched.id }));
      pushToast(`Switched perspective to ${matched.name} (${role.toUpperCase()})`, 'info');
    },
    [state.members, pushToast]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setAuthToken('');
    setSelectedIssueId(null);
    pushToast('Signed out of workspace', 'info');
  }, [pushToast]);

  // Project actions
  const setActiveProjectId = useCallback((projectId) => {
    setSelectedIssueId(null);
    setState((prev) => ({ ...prev, activeProjectId: projectId }));
  }, []);

  const createProject = useCallback(
    ({ name, key, description, color }) => {
      if (!can('manageProjects')) {
        pushToast('Only Admins and Project Leads can create projects.', 'error');
        return null;
      }
      const cleanKey = key.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'PRJ';
      const newProject = {
        id: `proj-${Date.now()}`,
        key: cleanKey,
        name: name.trim(),
        description: description?.trim() || 'Collaborative agile delivery project.',
        color: color || 'sf-proj-crimson',
        leadId: currentUser.id,
        wipLimits: { todo: 10, in_progress: 4, in_review: 3, done: 99 },
        createdAt: new Date().toISOString(),
      };
      const initialSprint = {
        id: `spr-${Date.now()}`,
        projectId: newProject.id,
        name: 'Sprint 1 · Kickoff',
        goal: 'Initial milestone delivery and architecture setup.',
        status: 'active',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date(Date.now() + 14 * 86400 * 1000).toISOString().slice(0, 10),
        committedPoints: 0,
        completedPoints: 0,
      };
      setState((prev) => ({
        ...prev,
        projects: [...prev.projects, newProject],
        sprints: [...prev.sprints, initialSprint],
        activeProjectId: newProject.id,
        activities: logActivity(prev, currentUser.id, 'created project', newProject.name),
      }));
      pushToast(`Created project ${newProject.name} (${newProject.key})`);
      return newProject;
    },
    [can, currentUser?.id, logActivity, pushToast]
  );

  const updateProject = useCallback(
    (projectId, updates) => {
      if (!can('manageProjects')) {
        pushToast('Only Admins and Project Leads can modify project settings.', 'error');
        return;
      }
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === projectId ? { ...p, ...updates } : p)),
      }));
      pushToast('Project settings updated');
    },
    [can, pushToast]
  );

  // Issue actions
  const openCreateIssueModal = useCallback((defaults = {}) => {
    setCreateIssueState({ open: true, defaults });
  }, []);

  const closeCreateIssueModal = useCallback(() => {
    setCreateIssueState({ open: false, defaults: {} });
  }, []);

  const createIssue = useCallback(
    (payload) => {
      if (!can('createIssue')) {
        pushToast('Viewers cannot create issues. Switch role to Developer or above.', 'error');
        return null;
      }
      const targetProject =
        state.projects.find((p) => p.id === (payload.projectId || activeProject?.id)) || activeProject;
      const existingNumbers = state.issues
        .filter((i) => i.projectId === targetProject.id)
        .map((i) => parseInt(i.key.split('-')[1], 10))
        .filter((n) => !Number.isNaN(n));
      const nextNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 101;
      const nowIso = new Date().toISOString();

      const newIssue = {
        id: `iss-${Date.now()}`,
        projectId: targetProject.id,
        sprintId: payload.sprintId || null,
        key: `${targetProject.key}-${nextNum}`,
        title: payload.title.trim(),
        description: payload.description?.trim() || '',
        status: payload.sprintId ? payload.status || 'todo' : 'backlog',
        priority: payload.priority || 'medium',
        type: payload.type || 'feature',
        storyPoints: Number(payload.storyPoints) || 3,
        assigneeId: payload.assigneeId || null,
        reporterId: currentUser.id,
        labels: payload.labels || [],
        dueDate: payload.dueDate || '',
        createdAt: nowIso,
        updatedAt: nowIso,
        subtasks: (payload.subtasks || []).map((title, idx) => ({
          id: `st-${Date.now()}-${idx}`,
          title,
          completed: false,
        })),
        comments: [],
      };

      setState((prev) => ({
        ...prev,
        issues: [newIssue, ...prev.issues],
        activities: logActivity(prev, currentUser.id, 'created', `${newIssue.key} · ${newIssue.title}`),
      }));
      pushToast(`Created ${newIssue.key}`);
      return newIssue;
    },
    [can, state.projects, state.issues, activeProject, currentUser?.id, logActivity, pushToast]
  );

  const updateIssue = useCallback(
    (issueId, updates) => {
      if (!can('editIssue')) {
        pushToast('Viewers have read-only access to issues.', 'error');
        return;
      }
      setState((prev) => {
        const target = prev.issues.find((i) => i.id === issueId);
        if (!target) return prev;
        const nextIssues = prev.issues.map((i) =>
          i.id === issueId ? { ...i, ...updates, updatedAt: new Date().toISOString() } : i
        );
        const statusChanged = updates.status && updates.status !== target.status;
        const nextActivities = statusChanged
          ? logActivity(
              prev,
              currentUser.id,
              `moved to ${updates.status.replace('_', ' ')}`,
              `${target.key} · ${target.title}`
            )
          : prev.activities;
        return { ...prev, issues: nextIssues, activities: nextActivities };
      });
    },
    [can, currentUser?.id, logActivity, pushToast]
  );

  const deleteIssue = useCallback(
    (issueId) => {
      if (!can('deleteIssue')) {
        pushToast('Only Admins and Project Leads can delete issues.', 'error');
        return;
      }
      const target = state.issues.find((i) => i.id === issueId);
      setState((prev) => ({
        ...prev,
        issues: prev.issues.filter((i) => i.id !== issueId),
        activities: target
          ? logActivity(prev, currentUser.id, 'deleted', `${target.key} · ${target.title}`)
          : prev.activities,
      }));
      if (selectedIssueId === issueId) setSelectedIssueId(null);
      pushToast(`Deleted ${target?.key || 'issue'}`, 'info');
    },
    [can, state.issues, selectedIssueId, currentUser?.id, logActivity, pushToast]
  );

  const addSubtask = useCallback(
    (issueId, title) => {
      if (!can('editIssue')) {
        pushToast('Viewers cannot modify subtasks.', 'error');
        return;
      }
      if (!title.trim()) return;
      setState((prev) => ({
        ...prev,
        issues: prev.issues.map((i) =>
          i.id === issueId
            ? {
                ...i,
                subtasks: [
                  ...(i.subtasks || []),
                  { id: `st-${Date.now()}`, title: title.trim(), completed: false },
                ],
                updatedAt: new Date().toISOString(),
              }
            : i
        ),
      }));
    },
    [can, pushToast]
  );

  const toggleSubtask = useCallback(
    (issueId, subtaskId) => {
      if (!can('editIssue')) {
        pushToast('Viewers cannot toggle subtasks.', 'error');
        return;
      }
      setState((prev) => ({
        ...prev,
        issues: prev.issues.map((i) =>
          i.id === issueId
            ? {
                ...i,
                subtasks: (i.subtasks || []).map((st) =>
                  st.id === subtaskId ? { ...st, completed: !st.completed } : st
                ),
                updatedAt: new Date().toISOString(),
              }
            : i
        ),
      }));
    },
    [can, pushToast]
  );

  const deleteSubtask = useCallback(
    (issueId, subtaskId) => {
      if (!can('editIssue')) return;
      setState((prev) => ({
        ...prev,
        issues: prev.issues.map((i) =>
          i.id === issueId
            ? {
                ...i,
                subtasks: (i.subtasks || []).filter((st) => st.id !== subtaskId),
                updatedAt: new Date().toISOString(),
              }
            : i
        ),
      }));
    },
    [can]
  );

  const addComment = useCallback(
    (issueId, body) => {
      if (!can('commentIssue') || !body.trim()) return;
      const target = state.issues.find((i) => i.id === issueId);
      setState((prev) => ({
        ...prev,
        issues: prev.issues.map((i) =>
          i.id === issueId
            ? {
                ...i,
                comments: [
                  ...(i.comments || []),
                  {
                    id: `cmt-${Date.now()}`,
                    authorId: currentUser.id,
                    body: body.trim(),
                    createdAt: new Date().toISOString(),
                  },
                ],
                updatedAt: new Date().toISOString(),
              }
            : i
        ),
        activities: target
          ? logActivity(prev, currentUser.id, 'commented on', target.key)
          : prev.activities,
      }));
      pushToast('Comment added');
    },
    [can, state.issues, currentUser?.id, logActivity, pushToast]
  );

  // Sprint actions
  const createSprint = useCallback(
    ({ name, goal, startDate, endDate }) => {
      if (!can('manageSprints')) {
        pushToast('Only Admins and Project Leads can create sprints.', 'error');
        return null;
      }
      const newSprint = {
        id: `spr-${Date.now()}`,
        projectId: activeProject.id,
        name: name.trim(),
        goal: goal?.trim() || '',
        status: 'planned',
        startDate,
        endDate,
        committedPoints: 0,
        completedPoints: 0,
      };
      setState((prev) => ({
        ...prev,
        sprints: [...prev.sprints, newSprint],
        activities: logActivity(prev, currentUser.id, 'planned sprint', newSprint.name),
      }));
      pushToast(`Sprint "${newSprint.name}" created`);
      return newSprint;
    },
    [can, activeProject?.id, currentUser?.id, logActivity, pushToast]
  );

  const startSprint = useCallback(
    (sprintId) => {
      if (!can('manageSprints')) {
        pushToast('Only Admins and Project Leads can start sprints.', 'error');
        return;
      }
      const target = state.sprints.find((s) => s.id === sprintId);
      if (!target) return;
      const alreadyActive = state.sprints.find(
        (s) => s.projectId === target.projectId && s.status === 'active'
      );
      if (alreadyActive) {
        pushToast(`Complete "${alreadyActive.name}" before starting another sprint.`, 'error');
        return;
      }
      const sprintPoints = state.issues
        .filter((i) => i.sprintId === sprintId)
        .reduce((sum, i) => sum + (Number(i.storyPoints) || 0), 0);

      setState((prev) => ({
        ...prev,
        sprints: prev.sprints.map((s) =>
          s.id === sprintId ? { ...s, status: 'active', committedPoints: sprintPoints } : s
        ),
        activities: logActivity(prev, currentUser.id, 'started sprint', target.name),
      }));
      pushToast(`${target.name} is now active!`);
    },
    [can, state.sprints, state.issues, currentUser?.id, logActivity, pushToast]
  );

  const completeSprint = useCallback(
    (sprintId, carryoverTargetSprintId = null) => {
      if (!can('manageSprints')) {
        pushToast('Only Admins and Project Leads can complete sprints.', 'error');
        return;
      }
      const target = state.sprints.find((s) => s.id === sprintId);
      if (!target) return;
      const sprintIssues = state.issues.filter((i) => i.sprintId === sprintId);
      const committed = sprintIssues.reduce((sum, i) => sum + (Number(i.storyPoints) || 0), 0);
      const completed = sprintIssues
        .filter((i) => i.status === 'done')
        .reduce((sum, i) => sum + (Number(i.storyPoints) || 0), 0);

      setState((prev) => ({
        ...prev,
        sprints: prev.sprints.map((s) =>
          s.id === sprintId
            ? { ...s, status: 'completed', committedPoints: committed, completedPoints: completed }
            : s
        ),
        issues: prev.issues.map((i) => {
          if (i.sprintId !== sprintId || i.status === 'done') return i;
          return {
            ...i,
            sprintId: carryoverTargetSprintId || null,
            status: carryoverTargetSprintId ? i.status : 'backlog',
            updatedAt: new Date().toISOString(),
          };
        }),
        activities: logActivity(prev, currentUser.id, 'completed sprint', target.name),
      }));
      pushToast(`Completed ${target.name} (${completed}/${committed} pts)`);
    },
    [can, state.sprints, state.issues, currentUser?.id, logActivity, pushToast]
  );

  // Team actions
  const inviteMember = useCallback(
    ({ name, email, role, title, capacityPoints }) => {
      if (!can('manageTeam')) {
        pushToast('Only Admins and Project Leads can invite members.', 'error');
        return null;
      }
      const duplicate = state.members.some(
        (m) => m.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (duplicate) {
        pushToast('A member with this email already exists.', 'error');
        return null;
      }
      const newMember = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role: role || 'member',
        title: title?.trim() || 'Software Engineer',
        avatarColor: AVATAR_COLORS[state.members.length % AVATAR_COLORS.length],
        capacityPoints: Number(capacityPoints) || 18,
        status: 'invited',
        joinedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        members: [...prev.members, newMember],
        activities: logActivity(prev, currentUser.id, 'invited', `${newMember.name} (${newMember.role})`),
      }));
      pushToast(`Invitation sent to ${newMember.email}`);
      return newMember;
    },
    [can, state.members, currentUser?.id, logActivity, pushToast]
  );

  const updateMemberRole = useCallback(
    (memberId, role) => {
      if (!can('manageTeam')) {
        pushToast('Only Admins and Project Leads can change member roles.', 'error');
        return;
      }
      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === memberId ? { ...m, role } : m)),
      }));
      pushToast('Member role updated');
    },
    [can, pushToast]
  );

  const removeMember = useCallback(
    (memberId) => {
      if (!can('manageTeam')) {
        pushToast('Only Admins and Project Leads can remove members.', 'error');
        return;
      }
      if (memberId === currentUser.id) {
        pushToast('You cannot remove your own active session.', 'error');
        return;
      }
      setState((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== memberId),
        issues: prev.issues.map((i) => (i.assigneeId === memberId ? { ...i, assigneeId: null } : i)),
      }));
      pushToast('Member removed from workspace', 'info');
    },
    [can, currentUser?.id, pushToast]
  );

  // Notifications & Settings
  const markNotificationRead = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const updateWorkspaceName = useCallback(
    (workspaceName) => {
      if (!can('manageWorkspace')) {
        pushToast('Only Admins can rename the workspace.', 'error');
        return;
      }
      setState((prev) => ({ ...prev, workspaceName: workspaceName.trim() || prev.workspaceName }));
      pushToast('Workspace name updated');
    },
    [can, pushToast]
  );

  const updateApiSettings = useCallback(
    (nextConfig) => {
      saveApiConfig(nextConfig);
      setApiConfigState(getApiConfig());
      pushToast(`API mode set to ${nextConfig.mode.toUpperCase()}`, 'info');
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialSeedData();
    setState(fresh);
    setSelectedIssueId(null);
    pushToast('Workspace reset to fresh demo seed data', 'info');
  }, [pushToast]);

  const value = {
    state,
    isAuthenticated,
    currentUser,
    activeProject,
    activeSprint,
    projectSprints,
    projectIssues,
    membersById,
    selectedIssue,
    selectedIssueId,
    setSelectedIssueId,
    createIssueState,
    openCreateIssueModal,
    closeCreateIssueModal,
    commandOpen,
    setCommandOpen,
    toasts,
    pushToast,
    dismissToast,
    apiConfig,
    updateApiSettings,
    can,
    login,
    register,
    loginAsDemo,
    switchDemoRole,
    logout,
    setActiveProjectId,
    createProject,
    updateProject,
    createIssue,
    updateIssue,
    deleteIssue,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    addComment,
    createSprint,
    startSprint,
    completeSprint,
    inviteMember,
    updateMemberRole,
    removeMember,
    markNotificationRead,
    markAllNotificationsRead,
    updateWorkspaceName,
    resetDemoData,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
