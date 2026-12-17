import { Skeleton } from "@/components/ui/skeleton";

/** Table body rows shown while a list loads. Varying widths avoid a "barcode" look. */
export function TableRowsSkeleton({
  rows = 6,
  cols,
}: {
  rows?: number;
  cols: number;
}) {
  const widths = ["w-24", "w-16", "w-20", "w-12", "w-28", "w-32"];
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} aria-hidden>
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-4 py-4">
              <Skeleton
                className={`h-4 ${widths[(r + c) % widths.length]} ${
                  c === 2 ? "h-6 rounded-full" : ""
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** A stat card's value while its number loads. */
export function StatValueSkeleton() {
  return <Skeleton className="mt-3 h-7 w-28" aria-hidden />;
}

/** Page heading + subtitle placeholder. */
export function PageHeadingSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
    </div>
  );
}

/** Route-level placeholder: a heading and a row of cards. */
export function NgoPageSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <PageHeadingSkeleton />
      <div
        className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-hidden
      >
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <Skeleton className="h-3 w-24" />
            <StatValueSkeleton />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Silhouette of the real shell (green sidebar + page area, the same frame the
 * hospital portal has) shown while the NGO session is still being read, so
 * the page doesn't flash blank.
 */
export function NgoShellSkeleton() {
  return (
    <div className="mc-portal mc-ngo" role="status" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div
        aria-hidden
        className="hidden flex-none flex-col gap-2.5 px-4 py-5 md:flex"
        style={{ width: 208, height: "100vh", background: "var(--c-teal)" }}
      >
        <Skeleton className="mb-4 h-7 w-3/4 bg-white/15" />
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full bg-white/10" />
        ))}
      </div>
      <div className="mc-shell">
        <div className="mc-page">
          <PageHeadingSkeleton />
        </div>
      </div>
    </div>
  );
}
