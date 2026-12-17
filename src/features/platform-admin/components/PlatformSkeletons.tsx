import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardBody } from "@/shared/ui/Card";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

/** Heading, a row of stat tiles and a list: the shape of most Platform Admin pages. */
export function PlatformPageSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div aria-hidden>
        <Skeleton className="h-[26px] w-64 max-w-full" />
        <Skeleton className="mt-2 h-3.5 w-80 max-w-[80%]" />

        <div className="mc-kpis" style={{ marginTop: 24 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="mc-kpi">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-2 h-7 w-12" />
            </div>
          ))}
        </div>

        <Card>
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

/**
 * A silhouette of the real shell (dark sidebar + page) shown while the
 * signed-in role is being checked, so the screen never flashes blank.
 */
export function PlatformShellSkeleton() {
  return (
    <div className="flex min-h-screen w-full" role="status" aria-busy="true">
      <span className="sr-only">Loading…</span>
      {/* Same width and colour as the console's sidebar (.mc-sidebar, 208px,
          near-black) and, like it, only from the tablet tier up. */}
      <aside
        aria-hidden
        className="hidden h-screen shrink-0 flex-col gap-2 p-4 min-[860px]:flex"
        style={{ width: 208, background: "#111418" }}
      >
        <Skeleton className="mb-5 h-9 w-36 bg-white/15" />
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-[34px] w-full bg-white/10"
            style={{ borderRadius: 9 }}
          />
        ))}
      </aside>
      <div className="mc-shell" aria-hidden>
        {/* The header bar exists on phones only (.mc-appheader). */}
        <div
          className="min-[860px]:hidden"
          style={{ height: 56, borderBottom: "1px solid var(--c-border)" }}
        />
        <main className="pa-main min-w-0 flex-1">
          <Skeleton className="h-[26px] w-64 max-w-full" />
          <Skeleton className="mt-2 h-3.5 w-80 max-w-[80%]" />
          <div className="mc-kpis" style={{ marginTop: 24 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton
                key={i}
                style={{ height: 76, borderRadius: "var(--r-card)" }}
              />
            ))}
          </div>
          <Skeleton style={{ height: 280, borderRadius: "var(--r-card)" }} />
        </main>
      </div>
    </div>
  );
}
