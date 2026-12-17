"use client";

import { formatZoned } from "@/shared/lib/zoned";

import type { Newborn, PncVisit } from "../types";
import {
  afterBirth,
  babyName,
  breastsLabel,
  feedingLabel,
  fpLabel,
  lochiaLabel,
  moodLabel,
  newbornCordLabel,
  newbornFeedingLabel,
  newbornJaundiceLabel,
  perineumLabel,
  uterusLabel,
} from "../words";

function findings(v: PncVisit): string[] {
  const out: string[] = [];
  if (v.weight_kg) out.push(`Weight ${Number(v.weight_kg)} kg`);
  if (v.uterus) out.push(`Womb: ${uterusLabel(v.uterus).toLowerCase()}`);
  if (v.lochia) out.push(`Lochia: ${lochiaLabel(v.lochia).toLowerCase()}`);
  if (v.perineum)
    out.push(`Perineum: ${perineumLabel(v.perineum).toLowerCase()}`);
  if (v.breasts) out.push(`Breasts: ${breastsLabel(v.breasts).toLowerCase()}`);
  if (v.breastfeeding)
    out.push(`Feeding: ${feedingLabel(v.breastfeeding).toLowerCase()}`);
  if (v.mood) out.push(`Mood: ${moodLabel(v.mood).toLowerCase()}`);
  return out;
}

export function PncVisitRow({
  visit: v,
  babies,
  zone,
  canCorrect,
  onCorrect,
  signLabels,
}: {
  visit: PncVisit;
  babies: Newborn[];
  zone: string | null;
  canCorrect: boolean;
  onCorrect: () => void;
  /** code → words, from the newborn danger-sign catalogue */
  signLabels: Record<string, string>;
}) {
  const when = formatZoned(v.visited_at, zone);
  const list = findings(v);
  const bp =
    v.reading &&
    v.reading.systolic_bp !== null &&
    v.reading.diastolic_bp !== null
      ? `BP ${Number(v.reading.systolic_bp)}/${Number(v.reading.diastolic_bp)}`
      : null;
  return (
    <article
      className="mc-row"
      aria-label={`Postnatal visit on ${when}`}
      style={{ alignItems: "flex-start" }}
    >
      <div className="mc-main">
        <div className="mc-title tabular-nums">
          {when}
          {v.contact_number ? ` · Contact ${v.contact_number}` : ""}
        </div>
        <div className="mc-meta">
          {afterBirth(v.postnatal)}
          {v.location ? ` · ${v.location.name}` : ""}
          {bp ? ` · ${bp}` : ""}
        </div>
        {list.length > 0 && (
          <div className="mc-meta" style={{ color: "var(--c-body)" }}>
            {list.join(" · ")}
          </div>
        )}
        {v.newborn_checks.map((c) => {
          const baby = babies.find((b) => b.id === c.newborn);
          const who = baby ? babyName(baby, babies.length) : "Baby";
          const parts = [
            c.weight_g !== null ? `${c.weight_g} g` : null,
            c.feeding !== "not_assessed"
              ? `feeding ${newbornFeedingLabel(c.feeding).toLowerCase()}`
              : null,
            c.cord !== "not_checked"
              ? `cord ${newbornCordLabel(c.cord).toLowerCase()}`
              : null,
            c.jaundice !== "not_checked"
              ? `jaundice ${newbornJaundiceLabel(c.jaundice).toLowerCase()}`
              : null,
            c.danger_signs_checked
              ? c.danger_signs_found.length > 0
                ? `signs found: ${c.danger_signs_found.map((s) => signLabels[s] ?? s).join(", ")}`
                : "no danger signs found"
              : null,
          ].filter(Boolean);
          return (
            <div key={c.newborn} className="mc-meta">
              {who}: {parts.length > 0 ? parts.join(" · ") : "examined"}
            </div>
          );
        })}
        {v.fp_counselling_done && (
          <div className="mc-meta">
            Family-planning counselling given
            {v.fp_method_chosen
              ? `: she chose ${fpLabel(v.fp_method_chosen).toLowerCase()}`
              : ""}
          </div>
        )}
        {v.flags.map((fl) => (
          <div
            key={fl.code}
            className="mc-meta"
            style={{ color: "var(--c-moderate-text)", fontWeight: 500 }}
          >
            {fl.detail}
          </div>
        ))}
        {v.notes && <div className="mc-meta">{v.notes}</div>}
        <div className="mc-hint">
          {v.recorded_by ? `Recorded by ${v.recorded_by.name}` : "Recorded"}
          {v.updated_by ? ` · corrected by ${v.updated_by.name}` : ""}
        </div>
      </div>
      {canCorrect && (
        <div className="mc-row-actions">
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={onCorrect}
          >
            Correct
          </button>
        </div>
      )}
    </article>
  );
}
