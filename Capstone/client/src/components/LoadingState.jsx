export default function LoadingState({ message = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-[70vh]' : 'py-16'
      }`}
    >
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-sand/40 border-t-taupe dark:border-taupe/40 dark:border-t-roseaccent" />
      <p className="text-sm font-medium text-taupe dark:text-sand/80">{message}</p>
    </div>
  );
}

export function ProductGridSkeleton({ count = 6, columns = 'sm:grid-cols-2 xl:grid-cols-3' }) {
  return (
    <div className={`grid gap-6 ${columns}`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card overflow-hidden">
          <div className="aspect-[5/4] animate-pulse bg-wheat/40 dark:bg-taupe/30" />
          <div className="space-y-3 p-4">
            <div className="flex justify-between">
              <div className="h-3 w-20 animate-pulse rounded bg-sand/40 dark:bg-taupe/30" />
              <div className="h-3 w-12 animate-pulse rounded bg-sand/40 dark:bg-taupe/30" />
            </div>
            <div className="h-4 w-3/4 animate-pulse rounded bg-sand/50 dark:bg-taupe/40" />
            <div className="h-3 w-full animate-pulse rounded bg-wheat/35 dark:bg-taupe/25" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-5 w-20 animate-pulse rounded bg-sand/50 dark:bg-taupe/40" />
              <div className="h-8 w-20 animate-pulse rounded-xl bg-sand/50 dark:bg-taupe/40" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
