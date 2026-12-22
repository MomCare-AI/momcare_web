import { day } from "@/features/daily-work/when";

import type { LabResult } from "../types";
import { labNumber } from "../words";
import { RangeMark } from "./RangeMark";
import s from "./labs.module.css";

/** One verified value: the figure, where it stands on its printed range, and the flag in words. */
export function ResultRow({ r }: { r: LabResult }) {
  return (
    <div className={s.result}>
      <div>
        <div className={s.test}>
          {r.analyte_label}: {labNumber(r.value)} {r.unit}
        </div>
        <span className={s.printed}>
          {[
            `Collected ${day(`${r.collected_on}T00:00:00`)}`,
            r.original_value
              ? `printed ${r.original_value} ${r.original_unit ?? ""}`.trim()
              : null,
            r.reference_text ? `range ${r.reference_text}` : null,
            r.verified_by ? `verified by ${r.verified_by.name}` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
      <RangeMark
        value={r.value}
        low={r.reference_low}
        high={r.reference_high}
      />
      {r.out_of_reference === true ? (
        <span className="mc-badge mc-badge-medium">
          Outside the printed range
        </span>
      ) : (
        <span />
      )}
    </div>
  );
}
