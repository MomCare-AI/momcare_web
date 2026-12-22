import { Skeleton } from "@/components/ui/skeleton";
import { Loader } from "@/shared/ui/Loader";
import { LogoWordmark } from "@/core/brand/Logo";

/**
 * Shown while the hospital and the person are still loading: the real frame
 * (our name and the top bar, the black menu) with nothing in it yet, so
 * nothing moves when the page arrives. No name, count or menu item is guessed.
 */
export function DashboardSkeleton() {
  return (
    <div className="mc-portal mc-frame">
      <div className="mc-appheader" aria-hidden>
        <span className="mc-appheader-logo">
          <LogoWordmark />
        </span>
        <div className="mc-appheader-end">
          <Skeleton className="mc-frame-wait" style={{ width: 170 }} />
          <Skeleton className="mc-frame-wait" style={{ width: 50 }} />
          <Skeleton className="mc-frame-wait" style={{ width: 150 }} />
        </div>
      </div>
      <div
        className="mc-sidebar"
        data-variant="desktop"
        data-collapsed="true"
        aria-hidden
      >
        <div className="mc-frame-dots">
          {Array.from({ length: 7 }).map((_, i) => (
            <span key={i} />
          ))}
        </div>
      </div>
      <div className="mc-shell">
        <div className="mc-page mc-frame-middle">
          <Loader label="Opening your hospital" />
        </div>
      </div>
    </div>
  );
}
