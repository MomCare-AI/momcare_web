"use client";

import { formatZoned } from "@/shared/lib/zoned";

import type { BirthRecord, Newborn } from "../types";
import {
  DOSES,
  FLAG_TEXT,
  NO_VALUE,
  WEIGHT_CATEGORY_TEXT,
  attendantLabel,
  babyName,
  complicationLabel,
  doseAnswerLabel,
  modeLabel,
  outcomeLabel,
  placeLabel,
  sexLabel,
  triLabel,
} from "../words";

function Baby({ n, total }: { n: Newborn; total: number }) {
  const weight = n.birth_weight_g === null ? NO_VALUE : `${n.birth_weight_g} g`;
  const apgar =
    n.apgar_1 === null && n.apgar_5 === null
      ? NO_VALUE
      : `${n.apgar_1 ?? NO_VALUE} at 1 min, ${n.apgar_5 ?? NO_VALUE} at 5 min`;
  const alive =
    n.outcome === "live_birth" || n.outcome === "early_neonatal_death";
  const doses = DOSES.filter((d) => n.birth_doses[d.code]);
  return (
    <article
      className="mc-row"
      aria-label={babyName(n, total)}
      style={{ alignItems: "flex-start" }}
    >
      <div className="mc-main">
        <div className="mc-title">
          {babyName(n, total)}{" "}
          <span
            className="mc-badge mc-badge-neutral"
            style={{ marginLeft: 4, verticalAlign: "1px" }}
          >
            {outcomeLabel(n.outcome)}
          </span>
          {n.preterm === true && (
            <span
              className="mc-badge mc-badge-medium"
              style={{ marginLeft: 6, verticalAlign: "1px" }}
            >
              Preterm
            </span>
          )}
        </div>
        <div className="mc-meta">
          {n.sex ? `${sexLabel(n.sex)} · ` : ""}Weight {weight}
          {n.birth_weight_category && n.birth_weight_category !== "normal"
            ? ` · ${WEIGHT_CATEGORY_TEXT[n.birth_weight_category]}`
            : ""}
        </div>
        <div className="mc-meta">
          Apgar {apgar} · Resuscitation:{" "}
          {triLabel(n.resuscitated).toLowerCase()}
        </div>
        {alive && n.breastfed_within_1h && (
          <div className="mc-meta">
            Breastfed within the first hour:{" "}
            {triLabel(n.breastfed_within_1h).toLowerCase()}
          </div>
        )}
        {alive && doses.length > 0 && (
          <div className="mc-meta">
            Birth doses:{" "}
            {doses
              .map(
                (d) =>
                  `${d.label.split(",")[0]} ${doseAnswerLabel(n.birth_doses[d.code] ?? "").toLowerCase()}`
              )
              .join("; ")}
          </div>
        )}
        {n.notes && <div className="mc-meta">{n.notes}</div>}
      </div>
    </article>
  );
}

/** The birth as recorded: when, where, how, who attended, what went wrong and each baby. */
export function BirthCard({
  birth: b,
  zone,
}: {
  birth: BirthRecord;
  zone: string | null;
}) {
  const age = b.gestational_age_at_birth;
  return (
    <>
      <div className="mc-title tabular-nums" style={{ marginBottom: 6 }}>
        Born {formatZoned(b.delivered_at, zone)}
        {age.display ? ` at ${age.display}` : ""}
        {b.postnatal_day !== null
          ? ` · day ${b.postnatal_day} after the birth`
          : ""}
      </div>
      <div className="mc-meta">
        {placeLabel(b.place)}
        {b.facility_name ? `: ${b.facility_name}` : ""} · {modeLabel(b.mode)} ·
        Attended by {attendantLabel(b.attended_by).toLowerCase()}
      </div>
      <div className="mc-meta">
        Estimated blood loss{" "}
        {b.estimated_blood_loss_ml === null
          ? NO_VALUE
          : `${b.estimated_blood_loss_ml} ml`}
      </div>
      {b.complications.length > 0 && (
        <div className="mc-meta">
          Complications:{" "}
          {b.complications
            .map((c) =>
              c === "other" && b.complications_other
                ? b.complications_other
                : complicationLabel(c)
            )
            .join("; ")}
        </div>
      )}
      {b.flags.map((flag) => (
        <p
          key={flag}
          className="mc-alert mc-alert-notice"
          style={{ margin: "8px 0" }}
        >
          {FLAG_TEXT[flag] ?? flag}
        </p>
      ))}
      {b.notes && <div className="mc-meta">{b.notes}</div>}
      <div
        className="mc-rows [&>.mc-row]:px-0!"
        style={{
          marginTop: 12,
          borderTop: "1px solid var(--c-border-soft)",
          borderBottom: "1px solid var(--c-border-soft)",
        }}
      >
        {b.newborns.map((n) => (
          <Baby key={n.id} n={n} total={b.newborns.length} />
        ))}
      </div>
      <div className="mc-hint" style={{ marginTop: 10 }}>
        Recorded {formatZoned(b.created_at, zone)}
        {b.recorded_by ? ` by ${b.recorded_by.name}` : ""}
        {b.updated_by
          ? ` · corrected by ${b.updated_by.name} ${formatZoned(b.updated_at, zone)}`
          : ""}
        .{" "}
        {b.is_editable
          ? `It can be corrected until ${formatZoned(b.editable_until, zone)}.`
          : "It can no longer be corrected."}
      </div>
    </>
  );
}
