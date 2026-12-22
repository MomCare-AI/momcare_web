import { Skeleton } from "@/components/ui/skeleton";
import { Loader } from "@/shared/ui/Loader";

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
            <td key={c}>
              {c === 0 ? (
                <span className="ngo-who">
                  <Skeleton className="h-[42px] w-[42px] flex-none rounded-full" />
                  <Skeleton className="h-4 w-28 rounded-full" />
                </span>
              ) : (
                <Skeleton
                  className={`h-4 rounded-full ${widths[(r + c) % widths.length]}`}
                />
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Lines of a list (a face, two lines of words) while it loads. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="ngo-list" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="ngo-item">
          <Skeleton className="h-[42px] w-[42px] flex-none rounded-full" />
          <span className="ngo-item-main">
            <Skeleton
              className={`h-4 rounded-full ${i % 2 ? "w-32" : "w-40"}`}
            />
            <Skeleton className="mt-2 h-3 w-24 rounded-full" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Route-level placeholder: a page is on its way. */
export function NgoPageSkeleton() {
  return (
    <div className="ngo-waiting">
      <Loader kind="water" label="Loading the page" />
    </div>
  );
}

/**
 * Silhouette of the real shell (the black menu standing free at the left, the
 * bar on top) shown while the NGO session is still being read, so the page
 * doesn't flash blank.
 */
export function NgoShellSkeleton() {
  return (
    <div className="mc-portal mc-ngo ngo-shellwait">
      <div className="ngo-shellwait-bar" aria-hidden>
        <Skeleton className="h-8 w-36 rounded-full" />
        <Skeleton className="ml-auto h-11 w-11 rounded-full" />
        <Skeleton className="h-11 w-40 rounded-full" />
      </div>
      <div className="ngo-shellwait-rail" aria-hidden>
        {Array.from({ length: 7 }).map((_, i) => (
          <span key={i} data-first={i === 0 || undefined} />
        ))}
      </div>
      <div className="ngo-waiting">
        <Loader kind="water" label="Loading" />
      </div>
    </div>
  );
}
