import { useMemo } from 'react';
import { Award, CheckCircle2, Download, Layers, Zap } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { ISSUE_PRIORITIES, ISSUE_STATUSES, ISSUE_TYPES } from '../utils/constants';
import { exportIssuesToCSV } from '../utils/formatters';
import { Avatar } from '../components/ui/Avatar';
import { RoleBadge } from '../components/ui/Badge';
import { BurndownChart } from '../components/charts/BurndownChart';
import { DistributionBar } from '../components/charts/DistributionBar';
import { VelocityChart } from '../components/charts/VelocityChart';

export function AnalyticsPage() {
  const {
    state,
    activeProject,
    activeSprint,
    projectSprints,
    projectIssues,
    membersById,
    can,
    pushToast,
  } = useWorkspace();

  const sprintsWithLivePoints = useMemo(() => {
    return projectSprints
      .filter((s) => s.status !== 'planned')
      .map((s) => {
        if (s.status !== 'active') return s;
        const list = projectIssues.filter((i) => i.sprintId === s.id);
        return {
          ...s,
          committedPoints: list.reduce((sum, i) => sum + (Number(i.storyPoints) || 0), 0),
          completedPoints: list
            .filter((i) => i.status === 'done')
            .reduce((sum, i) => sum + (Number(i.storyPoints) || 0), 0),
        };
      });
  }, [projectSprints, projectIssues]);

  const summary = useMemo(() => {
    const completedSprints = projectSprints.filter((s) => s.status === 'completed');
    const avgVelocity =
      completedSprints.length > 0
        ? Math.round(
            completedSprints.reduce((sum, s) => sum + (s.completedPoints || 0), 0) /
              completedSprints.length
          )
        : sprintsWithLivePoints.reduce((sum, s) => sum + s.completedPoints, 0);

    const totalDeliveredPts = projectIssues
      .filter((i) => i.status === 'done')
      .reduce((sum, i) => sum + (Number(i.storyPoints) || 0), 0);

    const activeList = activeSprint
      ? projectIssues.filter((i) => i.sprintId === activeSprint.id)
      : [];
    const activeTotal = activeList.reduce((sum, i) => sum + (Number(i.storyPoints) || 0), 0);
    const activeDone = activeList
      .filter((i) => i.status === 'done')
      .reduce((sum, i) => sum + (Number(i.storyPoints) || 0), 0);

    const bugCount = projectIssues.filter((i) => i.type === 'bug').length;
    const bugRatio =
      projectIssues.length > 0 ? Math.round((bugCount / projectIssues.length) * 100) : 0;

    return {
      avgVelocity,
      totalDeliveredPts,
      activeTotal,
      activeDone,
      bugRatio,
      bugCount,
    };
  }, [projectSprints, projectIssues, activeSprint, sprintsWithLivePoints]);

  const memberWorkload = useMemo(() => {
    return state.members.map((member) => {
      const assigned = projectIssues.filter((i) => i.assigneeId === member.id);
      const activeAssignedPts = assigned
        .filter((i) => i.status !== 'done' && i.status !== 'backlog')
        .reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
      const completedPts = assigned
        .filter((i) => i.status === 'done')
        .reduce((s, i) => s + (Number(i.storyPoints) || 0), 0);
      const capacity = member.capacityPoints || 0;
      const utilization =
        capacity > 0 ? Math.min(120, Math.round((activeAssignedPts / capacity) * 100)) : 0;

      return {
        member,
        issueCount: assigned.length,
        activeAssignedPts,
        completedPts,
        capacity,
        utilization,
      };
    });
  }, [state.members, projectIssues]);

  const statusItems = useMemo(
    () =>
      ISSUE_STATUSES.map((s) => ({
        id: s.id,
        label: s.shortLabel,
        count: projectIssues.filter((i) => i.status === s.id).length,
        barClass: s.barClass,
      })),
    [projectIssues]
  );

  const typeItems = useMemo(
    () =>
      ISSUE_TYPES.map((t) => ({
        id: t.id,
        label: t.label,
        count: projectIssues.filter((i) => i.type === t.id).length,
        barClass: t.barClass,
      })),
    [projectIssues]
  );

  const priorityItems = useMemo(
    () =>
      ISSUE_PRIORITIES.map((p) => ({
        id: p.id,
        label: p.label,
        count: projectIssues.filter((i) => i.priority === p.id).length,
        barClass: p.barClass,
      })),
    [projectIssues]
  );

  const handleExport = () => {
    if (!can('exportReports')) {
      pushToast('Viewers cannot export CSV reports.', 'error');
      return;
    }
    const sprintsById = Object.fromEntries(projectSprints.map((s) => [s.id, s]));
    exportIssuesToCSV(projectIssues, membersById, sprintsById, activeProject?.name);
    pushToast('Exported project issues CSV report');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">
            Sprint Velocity &amp; Engineering Analytics
          </h2>
          <p className="text-xs text-ink-muted">
            Live throughput, burndown, and team capacity metrics for {activeProject?.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={!can('exportReports')}
          className="btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV Report
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sf-card p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Average Velocity</span>
            <Zap className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-2 text-2xl font-bold text-ink tabular-nums">
            {summary.avgVelocity} pts
          </p>
          <p className="mt-1 text-xs text-ink-muted">Per completed sprint</p>
        </div>

        <div className="sf-card p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Delivered Points</span>
            <Award className="h-4 w-4 sf-text-slate" />
          </div>
          <p className="mt-2 text-2xl font-bold text-ink tabular-nums">
            {summary.totalDeliveredPts} pts
          </p>
          <p className="mt-1 text-xs text-ink-muted">Across {projectIssues.length} project issues</p>
        </div>

        <div className="sf-card p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Active Sprint Burn</span>
            <CheckCircle2 className="h-4 w-4 sf-text-taupe" />
          </div>
          <p className="mt-2 text-2xl font-bold text-ink tabular-nums">
            {summary.activeDone}/{summary.activeTotal} pts
          </p>
          <p className="mt-1 text-xs text-ink-muted">{activeSprint?.name || 'No active sprint'}</p>
        </div>

        <div className="sf-card p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Defect Ratio</span>
            <Layers className="h-4 w-4 sf-text-crimson" />
          </div>
          <p className="mt-2 text-2xl font-bold text-ink tabular-nums">
            {summary.bugRatio}%
          </p>
          <p className="mt-1 text-xs text-ink-muted">{summary.bugCount} bug tickets logged</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sf-card p-5">
          <VelocityChart sprints={sprintsWithLivePoints} />
        </div>
        <div className="sf-card p-5">
          <BurndownChart
            totalPoints={summary.activeTotal}
            completedPoints={summary.activeDone}
            sprintName={activeSprint?.name || activeProject?.name}
          />
        </div>
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="sf-card p-5">
          <DistributionBar title="By Status" items={statusItems} />
        </div>
        <div className="sf-card p-5">
          <DistributionBar title="By Issue Type" items={typeItems} />
        </div>
        <div className="sf-card p-5">
          <DistributionBar title="By Priority" items={priorityItems} />
        </div>
      </div>

      {/* Team Capacity Matrix */}
      <div className="sf-card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h3 className="text-sm font-semibold text-ink">
            Team Workload &amp; Capacity Allocation
          </h3>
          <p className="text-xs text-ink-muted">
            Active story point load relative to individual sprint capacity in {activeProject?.name}.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-subtle text-ink-muted uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3 font-semibold">Member</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold text-right">Issues</th>
                <th className="px-4 py-3 font-semibold text-right">Active Pts</th>
                <th className="px-4 py-3 font-semibold text-right">Completed Pts</th>
                <th className="px-5 py-3 font-semibold">Capacity Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-def">
              {memberWorkload.map(
                ({ member, issueCount, activeAssignedPts, completedPts, capacity, utilization }) => (
                  <tr key={member.id} className="hover:bg-subtle/60 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar member={member} size="sm" />
                        <div>
                          <p className="font-semibold text-ink">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-ink-muted">{member.title}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <RoleBadge role={member.role} />
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-ink">
                      {issueCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-ink">
                      {activeAssignedPts}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums sf-text-slate font-semibold">
                      {completedPts}
                    </td>
                    <td className="px-5 py-3 min-w-[180px]">
                      {capacity === 0 ? (
                        <span className="text-[11px] text-ink-muted">Read-only stakeholder</span>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 flex-1 rounded-full bg-subtle overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                utilization > 95
                                  ? 'sf-dot-crimson'
                                  : utilization > 75
                                    ? 'sf-dot-taupe'
                                    : 'sf-dot-slate'
                              }`}
                              style={{ width: `${Math.min(100, utilization)}%` }}
                            />
                          </div>
                          <span className="w-16 text-right font-mono text-[11px] text-ink-muted tabular-nums">
                            {activeAssignedPts}/{capacity} pts
                          </span>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
