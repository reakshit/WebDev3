export function DistributionBar({ title, items = [] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <div>
      {title && (
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {title}
          </h4>
          <span className="text-xs font-mono text-ink-muted tabular-nums">{total} total</span>
        </div>
      )}

      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-subtle gap-0.5">
        {total === 0 ? (
          <div className="h-full w-full bg-subtle" />
        ) : (
          items
            .filter((item) => item.count > 0)
            .map((item) => (
              <div
                key={item.id}
                style={{ width: `${(item.count / total) * 100}%` }}
                className={`h-full ${item.barClass} transition-all duration-300`}
                title={`${item.label}: ${item.count}`}
              />
            ))
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-ink-muted">
              <span className={`h-2 w-2 rounded-full ${item.barClass}`} />
              <span>{item.label}</span>
            </span>
            <span className="font-mono font-semibold text-ink tabular-nums">
              {item.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
