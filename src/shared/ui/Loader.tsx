import s from "./loader.module.css";

export type LoaderKind = "water" | "pulse" | "chat" | "band" | "report";

/**
 * What a wait looks like, by what is being waited for:
 *
 * - `water`: a circle filling with water. Pages and lists.
 * - `pulse`: a heartbeat drawn across. Readings, risk, alerts.
 * - `chat`: someone typing. Messages and notes.
 * - `band`: the band with its light going round. Devices.
 * - `report`: bars rising and falling. Reports and counts.
 *
 * Use it where a whole area is loading. Where the shape of what is coming is
 * known (a table, a row of counters), a skeleton is still better.
 */
export function Loader({
  kind = "water",
  label = "Loading",
  size = "md",
  className,
}: {
  kind?: LoaderKind;
  /** Read out, and written underneath. */
  label?: string;
  /** "sm" sits inside a card or a button row and shows no words. */
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={`${s.loader}${className ? ` ${className}` : ""}`}
      data-size={size}
    >
      <span aria-hidden className={s[kind]}>
        {kind === "water" && (
          <>
            <span className={s.wave} />
            <span className={s.wave} />
          </>
        )}
        {kind === "pulse" && (
          <svg viewBox="0 0 160 60">
            <path
              className={s.beatTrack}
              pathLength={100}
              d="M2 32H44L52 20L60 44L70 6L82 56L92 26L98 32H158"
            />
            <path
              className={s.beat}
              pathLength={100}
              d="M2 32H44L52 20L60 44L70 6L82 56L92 26L98 32H158"
            />
          </svg>
        )}
        {kind === "chat" && (
          <>
            <i />
            <i />
            <i />
          </>
        )}
        {kind === "band" && <span className={s.face} />}
        {kind === "report" && (
          <>
            <i />
            <i />
            <i />
            <i />
            <i />
          </>
        )}
      </span>
      <span className={size === "sm" ? "sr-only" : s.label}>{label}</span>
    </div>
  );
}
