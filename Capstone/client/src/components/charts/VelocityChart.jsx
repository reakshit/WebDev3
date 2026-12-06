export function VelocityChart({ sprints = [] }) {
  const data = sprints.map((s) => ({
    id: s.id,
    label: s.name.split('·')[0].trim(),
    committed: s.committedPoints || 0,
    completed: s.completedPoints || 0,
    status: s.status,
  }));

  const maxPoints = Math.max(10, ...data.flatMap((d) => [d.committed, d.completed]));
  const width = 560;
  const height = 210;
  const pad = { top: 18, right: 16, bottom: 30, left: 34 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const groupW = data.length > 0 ? plotW / data.length : plotW;
  const barW = Math.min(26, Math.max(12, groupW * 0.28));

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxPoints * r));

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Sprint Velocity Trend
          </h3>
          <p className="text-xs text-ink-muted">
            Committed vs completed story points across sprints
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[var(--border-strong)]" />
            Committed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-accent" />
            Completed
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-line text-xs text-ink-muted">
          No sprint velocity history yet.
        </div>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
          {yTicks.map((tick) => {
            const y = pad.top + plotH - (tick / maxPoints) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill="var(--text-muted)"
                  className="text-[10px] font-mono"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const centerX = pad.left + groupW * idx + groupW / 2;
            const committedH = (d.committed / maxPoints) * plotH;
            const completedH = (d.completed / maxPoints) * plotH;

            return (
              <g key={d.id}>
                <rect
                  x={centerX - barW - 2}
                  y={pad.top + plotH - committedH}
                  width={barW}
                  height={Math.max(2, committedH)}
                  rx="4"
                  fill="var(--border-strong)"
                >
                  <title>{`${d.label}: ${d.committed} committed pts`}</title>
                </rect>
                <rect
                  x={centerX + 2}
                  y={pad.top + plotH - completedH}
                  width={barW}
                  height={Math.max(2, completedH)}
                  rx="4"
                  fill="var(--accent)"
                  fillOpacity={d.status === 'active' ? 0.72 : 1}
                >
                  <title>{`${d.label}: ${d.completed} completed pts${d.status === 'active' ? ' (active)' : ''}`}</title>
                </rect>
                <text
                  x={centerX}
                  y={height - 8}
                  textAnchor="middle"
                  fill="var(--text-secondary)"
                  className="text-[10px] font-medium"
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
