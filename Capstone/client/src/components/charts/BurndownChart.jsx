import { useMemo, useState } from 'react';

export function BurndownChart({ totalPoints = 40, completedPoints = 16, sprintName = 'Active Sprint' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const points = useMemo(() => {
    const safeTotal = Math.max(totalPoints, 10);
    const remainingNow = Math.max(0, safeTotal - completedPoints);
    const totalDays = 10;
    const currentDay = 6;

    const series = [];
    for (let day = 0; day <= totalDays; day++) {
      const ideal = Math.round((safeTotal - (safeTotal / totalDays) * day) * 10) / 10;
      let actual = null;
      if (day <= currentDay) {
        if (day === 0) {
          actual = safeTotal;
        } else if (day === currentDay) {
          actual = remainingNow;
        } else {
          const progress = day / currentDay;
          const curve = safeTotal - (safeTotal - remainingNow) * Math.pow(progress, 0.85);
          actual = Math.max(0, Math.round(curve));
        }
      }
      series.push({ day: `D${day}`, ideal, actual });
    }
    return { series, maxY: Math.max(safeTotal, 10) };
  }, [totalPoints, completedPoints]);

  const width = 580;
  const height = 210;
  const pad = { top: 18, right: 20, bottom: 28, left: 36 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const getX = (idx) => pad.left + (idx / (points.series.length - 1)) * plotW;
  const getY = (val) => pad.top + plotH - (val / points.maxY) * plotH;

  const idealPath = points.series
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(p.ideal)}`)
    .join(' ');

  const actualPoints = points.series.filter((p) => p.actual !== null);
  const actualPath = actualPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(p.actual)}`)
    .join(' ');

  const areaPath =
    actualPoints.length > 0
      ? `${actualPath} L ${getX(actualPoints.length - 1)} ${pad.top + plotH} L ${getX(0)} ${pad.top + plotH} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(points.maxY * ratio));

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">
            Sprint Burndown
          </h3>
          <p className="text-xs text-ink-muted">
            Remaining story points vs ideal pace ({sprintName})
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[var(--text-secondary)]" />
            Ideal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Actual
          </span>
        </div>
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="burndownGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {yTicks.map((tick) => {
            const y = getY(tick);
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

          {/* X-axis Labels */}
          {points.series.map((p, idx) => (
            <text
              key={p.day}
              x={getX(idx)}
              y={height - 6}
              textAnchor="middle"
              fill="var(--text-muted)"
              className="text-[10px] font-mono"
            >
              {p.day}
            </text>
          ))}

          {/* Area & Lines */}
          {areaPath && <path d={areaPath} fill="url(#burndownGrad)" />}
          <path
            d={idealPath}
            fill="none"
            stroke="var(--text-secondary)"
            strokeOpacity="0.6"
            strokeWidth="1.75"
            strokeDasharray="5 4"
          />
          {actualPath && (
            <path
              d={actualPath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Interactive Points */}
          {points.series.map((p, idx) => (
            <g
              key={p.day}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={getX(idx) - 16}
                y={pad.top}
                width="32"
                height={plotH}
                fill="transparent"
              />
              {p.actual !== null && (
                <circle
                  cx={getX(idx)}
                  cy={getY(p.actual)}
                  r={hoveredIdx === idx ? 5 : 3.5}
                  fill="var(--accent)"
                  stroke="var(--bg-card)"
                  strokeWidth="2"
                />
              )}
            </g>
          ))}
        </svg>

        {hoveredIdx !== null && points.series[hoveredIdx] && (
          <div className="mt-1 flex items-center justify-end gap-4 text-[11px] font-mono text-ink-muted tabular-nums">
            <span className="font-semibold text-accent">
              {points.series[hoveredIdx].day}
            </span>
            <span>Ideal: {points.series[hoveredIdx].ideal} pts</span>
            <span>
              Remaining:{' '}
              {points.series[hoveredIdx].actual !== null
                ? `${points.series[hoveredIdx].actual} pts`
                : 'Upcoming'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
