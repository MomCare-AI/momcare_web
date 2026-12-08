"use client";

import { formatZoned } from "@/shared/lib/zoned";

import type { Visit } from "../types";
import {
  CHECKLIST_LABEL,
  MOVEMENT_LABEL,
  decimalText,
  oedemaLabel,
  presentationLabel,
} from "../words";

/** What was measured, as short "label: value" phrases; only what was recorded. */
function facts(v: Visit): string[] {
  const out: string[] = [];
  const r = v.reading;
  if (r && r.systolic_bp !== null && r.diastolic_bp !== null)
    out.push(
      `Blood pressure ${Number(r.systolic_bp)}/${Number(r.diastolic_bp)}`
    );
  if (r && r.heart_rate !== null)
    out.push(`Heart rate ${Number(r.heart_rate)}`);
  if (r && r.hemoglobin !== null)
    out.push(`Haemoglobin ${decimalText(r.hemoglobin)}`);
  if (v.weight_kg !== null)
    out.push(`Weight ${decimalText(v.weight_kg, "kg")}`);
  if (v.fundal_height_cm !== null)
    out.push(`Fundal height ${decimalText(v.fundal_height_cm, "cm")}`);
  if (v.fetal_heart_rate_bpm !== null)
    out.push(`Baby's heart ${v.fetal_heart_rate_bpm} bpm`);
  if (v.fetal_heart_not_heard) out.push("Baby's heart not heard");
  if (v.fetal_movements !== "not_asked")
    out.push(`Movements: ${MOVEMENT_LABEL[v.fetal_movements].toLowerCase()}`);
  if (v.presentation)
    out.push(`Position: ${presentationLabel(v.presentation).toLowerCase()}`);
  if (v.oedema) out.push(`Swelling: ${oedemaLabel(v.oedema).toLowerCase()}`);
  if (v.urine_protein !== "not_tested")
    out.push(`Urine protein ${v.urine_protein}`);
  if (v.urine_glucose !== "not_tested")
    out.push(`Urine sugar ${v.urine_glucose}`);
  return out;
}

export function VisitRow({
  visit,
  zone,
  canCorrect,
  onCorrect,
}: {
  visit: Visit;
  zone: string | null;
  canCorrect: boolean;
  onCorrect: () => void;
}) {
  const recorded = facts(visit);
  const checked = Object.entries(visit.checklist);
  return (
    <article
      className="mc-row"
      aria-label={`Visit on ${formatZoned(visit.visited_at, zone)}`}
    >
      <div className="mc-main">
        <div className="mc-title">
          {formatZoned(visit.visited_at, zone)}
          {visit.contact_number ? ` · Contact ${visit.contact_number}` : ""}
          {visit.gestational_age?.display
            ? ` · ${visit.gestational_age.display}`
            : ""}
        </div>
        <div className="mc-meta">
          {recorded.length > 0
            ? recorded.join(" · ")
            : "Nothing measured was recorded."}
        </div>
        {checked.length > 0 && (
          <div className="mc-meta">
            Check-up list:{" "}
            {checked
              .map(
                ([code, a]) =>
                  `${code.replace(/_/g, " ")} (${CHECKLIST_LABEL[a].toLowerCase()})`
              )
              .join(", ")}
          </div>
        )}
        {visit.flags.map((flag) => (
          <div
            key={flag.code}
            className="mc-meta"
            role="note"
            title={flag.source ?? undefined}
          >
            <span className="mc-badge mc-badge-medium">Check</span>{" "}
            {flag.detail}
          </div>
        ))}
        {visit.notes && <div className="mc-meta">Notes: {visit.notes}</div>}
        <div className="mc-meta">
          {visit.recorded_by
            ? `Recorded by ${visit.recorded_by.name}`
            : "Recorded by staff of another hospital"}
          {visit.updated_by ? ` · corrected by ${visit.updated_by.name}` : ""}
          {visit.location ? ` · ${visit.location.name}` : ""}
        </div>
      </div>
      {canCorrect && (
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={onCorrect}
        >
          Correct
        </button>
      )}
    </article>
  );
}
