import { LogoWordmark } from "@/core/brand/Logo";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader, type LoaderKind } from "@/shared/ui/Loader";

import s from "./skeletons.module.css";

/** A whole console page that has not arrived yet, inside the shell. */
export function PlatformPageSkeleton({
  kind = "water",
  label = "Loading",
}: {
  kind?: LoaderKind;
  label?: string;
}) {
  return (
    <div className={s.page}>
      <Loader kind={kind} label={label} />
    </div>
  );
}

/** Rows of a table that is on its way: the header is already there. */
export function TableSkeleton({
  rows = 6,
  cols,
}: {
  rows?: number;
  cols: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} aria-hidden>
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c}>
              {c === 0 ? (
                <span className="mc-who">
                  <Skeleton className={s.dot} />
                  <Skeleton className={s.name} />
                </span>
              ) : (
                <Skeleton
                  className={s.cell}
                  style={{ width: 52 + ((r * 3 + c * 5) % 6) * 9 }}
                />
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/**
 * The real frame (top bar, black icon menu, page) with nothing in it, shown
 * while the signed-in role is being checked, so the screen never flashes blank
 * and nothing moves when the console swaps in.
 */
export function PlatformShellSkeleton() {
  return (
    <div className="mc-portal mc-frame">
      <div className="mc-appheader" data-full="true" aria-hidden>
        <span className="mc-appheader-logo">
          <LogoWordmark />
        </span>
        <span className="mc-appheader-end">
          <Skeleton className={s.bell} />
          <Skeleton className={s.person} />
        </span>
      </div>
      <div
        className="mc-sidebar"
        data-variant="desktop"
        data-collapsed="true"
        data-plain="true"
        aria-hidden
      >
        <div className={s.rail}>
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} />
          ))}
        </div>
      </div>
      <div className="mc-shell">
        <div className="mc-page">
          <div className={s.page}>
            <Loader label="Opening the console" />
          </div>
        </div>
      </div>
    </div>
  );
}
