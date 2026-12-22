import { zonesOf } from "../ruler";
import s from "./bounds.module.css";

/** One measure's zones on a line. Decoration: the numbers stand in words beside it. */
export function RangeRuler(props: Parameters<typeof zonesOf>[0]) {
  const zones = zonesOf(props);
  if (zones.length === 0) return null;
  return (
    <span className={s.ruler} aria-hidden>
      {zones.map((z, i) => (
        <span
          key={i}
          data-zone={z.kind}
          style={{ left: `${z.from}%`, width: `${z.to - z.from}%` }}
        />
      ))}
    </span>
  );
}

/** What the ruler's colours mean, once above a table of them. */
export function RulerKey() {
  return (
    <ul className={s.key}>
      <li>
        <i data-zone="normal" aria-hidden /> Normal
      </li>
      <li>
        <i data-zone="outside" aria-hidden /> Outside normal
      </li>
      <li>
        <i data-zone="urgent" aria-hidden /> Urgent
      </li>
    </ul>
  );
}
