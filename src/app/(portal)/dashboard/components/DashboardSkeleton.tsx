import { Skeleton } from "@/components/ui/skeleton";

/**
 * Shown the moment someone lands in the portal, while `org`/`user` are
 * still loading — replaces the old plain "Loading your hospital…" text
 * with a silhouette of the real shell (sidebar + topbar + content cards),
 * so the transition into the real dashboard doesn't read as a jump cut.
 * Nothing here is real data (no org/role is known yet at this point), so
 * it's deliberately generic rather than guessing at nav items or counts.
 */
export function DashboardSkeleton() {
  return (
    <div className="mc-portal">
      {/* Same width as the real sidebar (.mc-sidebar, 208px) and, like it,
          only from the tablet tier up, so nothing shifts when it swaps in. */}
      <div
        className="max-[859px]:hidden"
        style={{
          width: 208,
          flex: "none",
          height: "100vh",
          background: "var(--c-teal)",
          padding: "20px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <Skeleton
          className="bg-white/15"
          style={{ width: "70%", height: 20, marginBottom: 18 }}
        />
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton
            key={i}
            className="bg-white/10"
            style={{ width: "100%", height: 34, borderRadius: 9 }}
          />
        ))}
      </div>

      <div className="mc-shell">
        {/* The app header bar exists on phones only (.mc-appheader). */}
        <div
          className="min-[860px]:hidden"
          style={{
            height: 56,
            borderBottom: "1px solid var(--c-border)",
            display: "flex",
            alignItems: "center",
            padding: "0 28px",
          }}
        >
          <Skeleton style={{ width: 160, height: 16 }} />
        </div>

        <div className="mc-page">
          <Skeleton style={{ width: 220, height: 26, marginBottom: 8 }} />
          <Skeleton
            style={{
              width: 320,
              maxWidth: "80%",
              height: 14,
              marginBottom: 24,
            }}
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))",
              gap: 16,
              marginBottom: 24,
            }}
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton
                key={i}
                style={{ height: 76, borderRadius: "var(--r-card)" }}
              />
            ))}
          </div>

          <Skeleton style={{ height: 320, borderRadius: "var(--r-card)" }} />
        </div>
      </div>
    </div>
  );
}
