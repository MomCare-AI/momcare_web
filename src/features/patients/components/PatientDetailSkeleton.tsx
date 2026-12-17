import { Skeleton } from "@/components/ui/skeleton";

/**
 * Shown while a patient's own record (`usePatient`) is still loading —
 * replaces the old plain "Loading patient…" text with a silhouette of the
 * real page (header banner, tab strip, Overview's three-card row), so
 * opening a patient doesn't read as a jump cut from table to content.
 * Nothing here is real data — no patient is known yet at this point.
 */
export function PatientDetailSkeleton() {
  return (
    <div>
      <Skeleton style={{ width: 90, height: 16, marginBottom: 14 }} />

      <div
        className="mc-hero"
        style={{
          marginBottom: 18,
          padding: "12px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            minWidth: 0,
          }}
        >
          <Skeleton
            className="rounded-full"
            style={{ width: 38, height: 38 }}
          />
          <div>
            <Skeleton
              style={{
                width: 160,
                maxWidth: "100%",
                height: 16,
                marginBottom: 6,
              }}
            />
            <Skeleton style={{ width: 220, maxWidth: "100%", height: 12 }} />
          </div>
        </div>
        <Skeleton
          style={{
            width: 90,
            height: 28,
            borderRadius: "var(--r-pill)",
            flexShrink: 0,
          }}
        />
      </div>

      <div
        className="overflow-hidden"
        style={{
          display: "flex",
          gap: 24,
          borderBottom: "1px solid var(--c-border)",
          marginBottom: 20,
          paddingBottom: 12,
        }}
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton
            key={i}
            className="shrink-0"
            style={{ width: 70, height: 14 }}
          />
        ))}
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr]"
        style={{ gap: 18, marginBottom: 18 }}
      >
        <Skeleton style={{ height: 160, borderRadius: "var(--r-card)" }} />
        <Skeleton style={{ height: 160, borderRadius: "var(--r-card)" }} />
        <Skeleton style={{ height: 160, borderRadius: "var(--r-card)" }} />
      </div>

      <Skeleton style={{ height: 220, borderRadius: "var(--r-card)" }} />
    </div>
  );
}
