import { placeInRange } from "../charts";
import s from "./labs.module.css";

const SAID = {
  below: "Below the printed range",
  inside: "Inside the printed range",
  above: "Above the printed range",
};

/**
 * One value on the range its own report printed. Nothing is drawn when the
 * report printed no full range: a value is never assumed to be normal.
 */
export function RangeMark({
  value,
  low,
  high,
}: {
  value: string | null | undefined;
  low: string | null | undefined;
  high: string | null | undefined;
}) {
  const place = placeInRange(value, low, high);
  if (!place) return <span className={s.range}>No range to compare</span>;
  return (
    <span className={s.range} data-side={place.side}>
      <span className={s.line} aria-hidden>
        <i style={{ left: `${place.from}%`, right: `${100 - place.to}%` }} />
        <b style={{ left: `${place.at}%` }} />
      </span>
      {SAID[place.side]}
    </span>
  );
}
