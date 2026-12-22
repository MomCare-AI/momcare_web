import type { Device } from "@/features/monitoring/types";

import { LOW_BATTERY } from "../bandCharts";
import s from "./bands.module.css";

/** A small drawing of the band; its light says what the band is now. */
export function BandPicture({
  status,
  size = 46,
}: {
  status: Device["status"];
  size?: number;
}) {
  return (
    <span
      className={s.picture}
      data-status={status}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 46 46">
        <path
          className={s.strap}
          d="M17 3h12l1.6 9.4H15.4zM15.4 33.6h15.2L29 43H17z"
        />
        <rect className={s.case} x="11" y="11" width="24" height="24" rx="8" />
        <path className={s.light} d="M15.5 23.5h4l2-5 3.4 9 2-4h3.6" />
      </svg>
    </span>
  );
}

/** A battery filled to its last reported charge; empty and dashed with none. */
export function Battery({ percent }: { percent: number | null }) {
  const low = percent !== null && percent < LOW_BATTERY;
  return (
    <span className={s.battery}>
      <span
        className={s.cell}
        data-none={percent === null ? "true" : undefined}
        aria-hidden
      >
        {percent !== null && (
          <i
            data-low={low ? "true" : undefined}
            style={{ width: `${Math.max(4, Math.min(100, percent))}%` }}
          />
        )}
      </span>
      <span>
        {percent === null ? "No report" : `${percent}%`}
        {low && <span className={s.sub}>Low battery</span>}
      </span>
    </span>
  );
}
