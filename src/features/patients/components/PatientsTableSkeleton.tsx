import { Skeleton } from "@/components/ui/skeleton";

/**
 * Stands in for PatientsTable while a list loads: the same toolbar (search
 * box and filters button), a header band where the table's blue header sits,
 * and rows with the table's column rhythm (name, statuses, gestational age,
 * care team, risk), so the page does not jump when the real patients arrive.
 */
export function PatientsTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading patients…</span>
      <div aria-hidden>
        <div className="mc-table-toolbar">
          <Skeleton className="h-9 w-full max-w-[260px]" />
          <Skeleton className="h-8 w-36" />
        </div>
        <div className="mt-3.5 h-8 bg-[var(--c-border-soft)]" />
        <div className="mc-rows">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="mc-row"
              style={{ gap: 18, alignItems: "center", flexWrap: "nowrap" }}
            >
              <div style={{ flex: "2 1 160px", minWidth: 0 }}>
                <Skeleton
                  className="h-4"
                  style={{ width: i % 2 ? "62%" : "74%" }}
                />
              </div>
              <Skeleton
                className="shrink-0 rounded-full"
                style={{ width: 64, height: 20 }}
              />
              <Skeleton
                className="hidden h-3.5 sm:block"
                style={{ flex: "1 1 70px", maxWidth: 90 }}
              />
              <Skeleton
                className="hidden h-3.5 md:block"
                style={{ flex: "1 1 90px", maxWidth: 130 }}
              />
              <Skeleton
                className="hidden h-3.5 lg:block"
                style={{ flex: "1 1 90px", maxWidth: 130 }}
              />
              <Skeleton
                className="shrink-0 rounded-full"
                style={{ width: 82, height: 22 }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
