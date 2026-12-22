import { ArrowUpRight, CalendarHeart } from "lucide-react";

const DAY = 86_400_000;
const TERM = 280;
// The ring's circle: radius 20 in a 48 box, so its length is 2πr.
const RING = 2 * Math.PI * 20;

/**
 * Her due date and how long is left, at the right end of the record's tabs.
 * A lime ring shows how far through the forty weeks she is; the whole pill
 * opens her Pregnancy page, where the dates are kept. From the pregnancy's
 * own estimated due date; without one it says so.
 */
export function DueDateChip({
  edd,
  source,
  onOpen,
  now = new Date(),
}: {
  edd: string | null | undefined;
  /** How the date was set, e.g. "LMP" or "Ultrasound". */
  source?: string | null;
  /** Opens her Pregnancy page. */
  onOpen?: () => void;
  now?: Date;
}) {
  const m = edd ? /^(\d{4})-(\d{2})-(\d{2})/.exec(edd) : null;
  if (!m) {
    const inner = (
      <>
        <span className="mc-duechip-ring" aria-hidden>
          <CalendarHeart size={18} strokeWidth={1.9} />
        </span>
        <span className="mc-duechip-text">
          <b>Due date not recorded</b>
          <small>Add it on her Pregnancy page</small>
        </span>
      </>
    );
    return onOpen ? (
      <button
        type="button"
        className="mc-duechip"
        data-empty="true"
        onClick={onOpen}
      >
        {inner}
      </button>
    ) : (
      <span className="mc-duechip" data-empty="true">
        {inner}
      </span>
    );
  }

  const due = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((due.getTime() - today.getTime()) / DAY);
  const left =
    days > 13
      ? `${Math.floor(days / 7)} weeks to go`
      : days > 1
        ? `${days} days to go`
        : days === 1
          ? "Due tomorrow"
          : days === 0
            ? "Due today"
            : `${-days} day${days === -1 ? "" : "s"} past due`;
  const date = due.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const done = Math.min(1, Math.max(0, (TERM - days) / TERM));
  const week = Math.floor((TERM - days) / 7);
  const weekWords = week >= 0 && week <= 42 ? `, week ${week} of 40` : "";
  const label = `${left}, due ${date}${weekWords}${
    source ? `, dated by ${source}` : ""
  }`;

  const inner = (
    <>
      <span className="mc-duechip-ring" aria-hidden>
        <svg
          className="mc-duechip-circle"
          viewBox="0 0 48 48"
          width="48"
          height="48"
        >
          <circle className="mc-duechip-track" cx="24" cy="24" r="20" />
          <circle
            className="mc-duechip-arc"
            cx="24"
            cy="24"
            r="20"
            strokeDasharray={`${done * RING} ${RING}`}
          />
        </svg>
        <CalendarHeart size={18} strokeWidth={1.9} />
      </span>
      <span className="mc-duechip-text">
        <b>{left}</b>
        <small>Due {date}</small>
      </span>
      {onOpen && (
        <span className="mc-duechip-go" aria-hidden>
          <ArrowUpRight size={16} strokeWidth={2.2} />
        </span>
      )}
    </>
  );

  return onOpen ? (
    <button
      type="button"
      onClick={onOpen}
      className="mc-duechip"
      data-late={days < 0 ? "true" : undefined}
      aria-label={`${label}. Open her pregnancy`}
      title={label}
    >
      {inner}
    </button>
  ) : (
    <span
      className="mc-duechip"
      data-late={days < 0 ? "true" : undefined}
      aria-label={label}
      title={label}
    >
      {inner}
    </span>
  );
}
