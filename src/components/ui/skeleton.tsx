/**
 * Shown the instant a link is tapped, while the next page's data loads, so a
 * tap always gets an immediate visible answer. The shimmer stops under
 * prefers-reduced-motion.
 */
export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton block rounded-[var(--radius-sm)] ${className}`} />;
}

export function PageSkeleton({ label = "Loading", rows = 4, wide = false }: { label?: string; rows?: number; wide?: boolean }) {
  return (
    <div role="status" aria-live="polite" className={`mx-auto w-full px-4 py-8 sm:px-6 ${wide ? "max-w-7xl" : "max-w-6xl"}`}>
      <span className="sr-only">{label}</span>
      <Skeleton className="h-8 w-56 max-w-full" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="card flex items-center gap-4 p-4">
            <Skeleton className="size-14 shrink-0 rounded-[var(--radius-sm)]" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-2 h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
