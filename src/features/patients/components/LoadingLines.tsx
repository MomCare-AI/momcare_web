import { Skeleton } from "@/components/ui/skeleton";

const WIDTHS = ["72%", "54%", "64%", "40%", "58%"];

/**
 * A few grey text-shaped bars where a panel's text will appear, in place of a
 * bare "Loading…" line. The words stay in the DOM (visually hidden) so screen
 * readers and tests still read exactly what the line used to say; the bars
 * themselves are hidden from assistive tech. Skeleton already stops pulsing
 * for anyone who asks for reduced motion.
 */
export function LoadingLines({
  label,
  lines = 3,
}: {
  label: string;
  lines?: number;
}) {
  return (
    <div>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="flex flex-col gap-2.5 py-0.5">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-3.5"
            style={{ width: WIDTHS[i % WIDTHS.length] }}
          />
        ))}
      </div>
    </div>
  );
}
