import { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  FolderPlus,
  Moon,
  RotateCcw,
  Save,
  Sun,
  XCircle,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { checkBackendHealth } from '../services/apiClient';
import { PROJECT_COLORS } from '../utils/constants';
import { Modal } from '../components/ui/Modal';

export function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const {
    state,
    activeProject,
    setActiveProjectId,
    createProject,
    updateProject,
    updateWorkspaceName,
    apiConfig,
    updateApiSettings,
    resetDemoData,
    can,
  } = useWorkspace();

  const [workspaceNameDraft, setWorkspaceNameDraft] = useState(state.workspaceName);
  const [wipTodo, setWipTodo] = useState(activeProject?.wipLimits?.todo ?? 10);
  const [wipInProgress, setWipInProgress] = useState(activeProject?.wipLimits?.in_progress ?? 4);
  const [wipInReview, setWipInReview] = useState(activeProject?.wipLimits?.in_review ?? 3);

  useEffect(() => {
    setWipTodo(activeProject?.wipLimits?.todo ?? 10);
    setWipInProgress(activeProject?.wipLimits?.in_progress ?? 4);
    setWipInReview(activeProject?.wipLimits?.in_review ?? 3);
  }, [activeProject]);

  // API connection state
  const [apiMode, setApiMode] = useState(apiConfig.mode);
  const [apiUrl, setApiUrl] = useState(apiConfig.baseUrl);
  const [healthResult, setHealthResult] = useState(null);
  const [testingHealth, setTestingHealth] = useState(false);

  // New project modal
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projName, setProjName] = useState('');
  const [projKey, setProjKey] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projColor, setProjColor] = useState(PROJECT_COLORS[0]);

  const handleTestHealth = async () => {
    setTestingHealth(true);
    const res = await checkBackendHealth(apiUrl);
    setHealthResult(res);
    setTestingHealth(false);
  };

  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!projName.trim() || !projKey.trim()) return;
    const created = createProject({
      name: projName,
      key: projKey,
      description: projDesc,
      color: projColor,
    });
    if (created) {
      setProjName('');
      setProjKey('');
      setProjDesc('');
      setProjectModalOpen(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-lg font-bold text-ink">
          Workspace, Projects &amp; Backend Settings
        </h2>
        <p className="text-xs text-ink-muted">
          Configure workspace appearance, Kanban WIP thresholds, and your MERN Express API connection.
        </p>
      </div>

      {/* Workspace & Theme */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="sf-card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-ink">
            Workspace Identity
          </h3>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Workspace Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                disabled={!can('manageWorkspace')}
                value={workspaceNameDraft}
                onChange={(e) => setWorkspaceNameDraft(e.target.value)}
                className="sf-input flex-1 px-3 py-2 text-xs disabled:opacity-60"
              />
              <button
                type="button"
                disabled={!can('manageWorkspace')}
                onClick={() => updateWorkspaceName(workspaceNameDraft)}
                className="btn-accent inline-flex items-center gap-1 px-3.5 py-2 text-xs disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                Save
              </button>
            </div>
            {!can('manageWorkspace') && (
              <p className="mt-1.5 text-[11px] text-ink-muted">
                Requires Admin role to rename the workspace.
              </p>
            )}
          </div>
        </div>

        <div className="sf-card p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">Theme Mode</h3>
            <p className="mt-1 text-xs text-ink-muted">
              Currently using <span className="font-semibold capitalize">{theme}</span> mode.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-ghost inline-flex items-center gap-2 px-4 py-2 text-xs shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 sf-text-taupe" />
            ) : (
              <Moon className="h-4 w-4 text-accent" />
            )}
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>

      {/* Projects & WIP Limits */}
      <div className="sf-card p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Projects &amp; Kanban WIP Limits
            </h3>
            <p className="text-xs text-ink-muted">
              Switch projects or configure Work-In-Progress limits for {activeProject?.name}.
            </p>
          </div>

          <button
            type="button"
            disabled={!can('manageProjects')}
            onClick={() => setProjectModalOpen(true)}
            className="btn-accent inline-flex items-center gap-1.5 px-3 py-2 text-xs disabled:opacity-50"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New Project
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {state.projects.map((proj) => {
            const isActive = proj.id === activeProject?.id;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => {
                  setActiveProjectId(proj.id);
                  setWipTodo(proj.wipLimits?.todo ?? 10);
                  setWipInProgress(proj.wipLimits?.in_progress ?? 4);
                  setWipInReview(proj.wipLimits?.in_review ?? 3);
                }}
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  isActive
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/25 bg-[var(--accent-soft)]'
                    : 'border-line bg-surface hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold shrink-0 ${proj.color || 'sf-proj-crimson'}`}
                  >
                    {proj.key}
                  </span>
                  <span className="text-xs font-bold text-ink truncate">
                    {proj.name}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-ink-muted line-clamp-2">
                  {proj.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="border-t border-line pt-4">
          <p className="text-xs font-semibold text-ink mb-3">
            WIP Limits for {activeProject?.name}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-[11px] text-ink-muted mb-1">To Do Max</label>
              <input
                type="number"
                min="1"
                max="50"
                disabled={!can('manageProjects')}
                value={wipTodo}
                onChange={(e) => setWipTodo(Number(e.target.value))}
                className="sf-input w-full px-3 py-1.5 text-xs disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-[11px] text-ink-muted mb-1">In Progress Max</label>
              <input
                type="number"
                min="1"
                max="50"
                disabled={!can('manageProjects')}
                value={wipInProgress}
                onChange={(e) => setWipInProgress(Number(e.target.value))}
                className="sf-input w-full px-3 py-1.5 text-xs disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-[11px] text-ink-muted mb-1">In Review Max</label>
              <input
                type="number"
                min="1"
                max="50"
                disabled={!can('manageProjects')}
                value={wipInReview}
                onChange={(e) => setWipInReview(Number(e.target.value))}
                className="sf-input w-full px-3 py-1.5 text-xs disabled:opacity-60"
              />
            </div>
            <button
              type="button"
              disabled={!can('manageProjects')}
              onClick={() =>
                updateProject(activeProject.id, {
                  wipLimits: {
                    todo: wipTodo,
                    in_progress: wipInProgress,
                    in_review: wipInReview,
                    done: 99,
                  },
                })
              }
              className="btn-accent px-4 py-2 text-xs disabled:opacity-50"
            >
              Save WIP Limits
            </button>
          </div>
        </div>
      </div>

      {/* MERN Express Backend Connection Panel */}
      <div className="sf-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="rounded-xl border sf-badge-crimson p-2">
              <Database className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">
                MERN Backend API Connection
              </h3>
              <p className="text-xs text-ink-muted">
                Test your Node.js / Express REST API once built (see <code className="font-mono text-accent">BACKEND_API_CONTRACT.md</code>).
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Data Source Mode
            </label>
            <select
              value={apiMode}
              onChange={(e) => setApiMode(e.target.value)}
              className="sf-input w-full px-3 py-2 text-xs"
            >
              <option value="mock">Demo Sandbox (localStorage)</option>
              <option value="live">Live Express API (JWT + MongoDB)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">
              Express API Base URL
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="url"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://localhost:5000/api"
                className="sf-input flex-1 min-w-[200px] px-3 py-2 font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleTestHealth}
                disabled={testingHealth}
                className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-xs disabled:opacity-50"
              >
                <Activity className="h-3.5 w-3.5" />
                {testingHealth ? 'Pinging...' : 'Test /health'}
              </button>
              <button
                type="button"
                onClick={() => updateApiSettings({ mode: apiMode, baseUrl: apiUrl })}
                className="btn-accent px-3.5 py-2 text-xs"
              >
                Save Config
              </button>
            </div>
          </div>
        </div>

        {healthResult && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              healthResult.ok
                ? 'sf-badge-slate'
                : 'sf-badge-crimson'
            }`}
          >
            {healthResult.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0" />
            )}
            <span>
              {healthResult.ok
                ? `Connected to ${apiUrl}/health (HTTP ${healthResult.status}, ${healthResult.latencyMs}ms)`
                : `Connection failed (${healthResult.message}). Make sure your Express server is running and CORS is enabled.`}
            </span>
          </div>
        )}
      </div>

      {/* Reset Demo Data */}
      <div className="sf-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Reset Sandbox Seed Data
          </h3>
          <p className="text-xs text-ink-muted">
            Restore initial sample projects, sprints, team members, and issues in localStorage.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 rounded-xl border sf-badge-crimson px-3.5 py-2 text-xs font-semibold hover:opacity-90 transition-opacity"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      </div>

      {/* Create Project Modal */}
      <Modal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title="Create New Project"
        subtitle="Set up a project board and initial sprint"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-ink mb-1">
                Project Name *
              </label>
              <input
                type="text"
                required
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="Analytics Pipeline"
                className="sf-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Key *
              </label>
              <input
                type="text"
                required
                maxLength={5}
                value={projKey}
                onChange={(e) => setProjKey(e.target.value.toUpperCase())}
                placeholder="AN"
                className="sf-input w-full px-3 py-2 font-mono text-xs uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="Goals and technical scope for this project..."
              className="sf-input w-full px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Project Accent
            </label>
            <div className="flex gap-2">
              {PROJECT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setProjColor(color)}
                  className={`h-7 w-7 rounded-lg ${color} ${
                    projColor === color ? 'ring-2 ring-offset-2 ring-[var(--accent)] ring-offset-[var(--bg-card)]' : ''
                  }`}
                  aria-label={`Select color ${color}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProjectModalOpen(false)}
              className="btn-ghost px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-accent px-4 py-2 text-xs"
            >
              Create Project
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
