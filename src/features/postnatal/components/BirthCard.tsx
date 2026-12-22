"use client";

import type { ReactNode } from "react";

import { formatZoned } from "@/shared/lib/zoned";

import type { BirthRecord, Newborn } from "../types";
import {
  DOSES,
  FLAG_TEXT,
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
import s from "./postnatal.module.css";

const NOT_RECORDED = "Not recorded";

function Baby({ n, total }: { n: Newborn; total: number }) {
  const apgar =
    n.apgar_1 === null && n.apgar_5 === null
      ? NOT_RECORDED
      : `${n.apgar_1 ?? "not recorded"} at 1 min, ${n.apgar_5 ?? "not recorded"} at 5 min`;
  const alive =
    n.outcome === "live_birth" || n.outcome === "early_neonatal_death";
  const doses = DOSES.filter((d) => n.birth_doses[d.code]);
  const name = babyName(n, total);
  return (
    <article className={s.baby} aria-label={name}>
      <div className={s.babyHead}>
        <h3>{name}</h3>
        <span className={s.tag}>{outcomeLabel(n.outcome)}</span>
        {n.preterm === true && (
          <span className={s.tag} data-tone="medium">
            Preterm
          </span>
        )}
      </div>
      <ul className={s.facts} aria-label="At birth">
        {n.sex && (
          <li>
            <span>Sex</span> <b>{sexLabel(n.sex)}</b>
          </li>
        )}
        <li>
          <span>Weight</span>{" "}
          <b>
            {n.birth_weight_g === null ? NOT_RECORDED : `${n.birth_weight_g} g`}
          </b>
          {n.birth_weight_category && n.birth_weight_category !== "normal" && (
            <>
              {" "}
              <small>{WEIGHT_CATEGORY_TEXT[n.birth_weight_category]}</small>
            </>
          )}
        </li>
        <li>
          <span>Apgar</span> <b>{apgar}</b>
        </li>
        <li>
          <span>Resuscitation</span> <b>{triLabel(n.resuscitated)}</b>
        </li>
        {alive && n.breastfed_within_1h && (
          <li>
            <span>Breastfed within the first hour</span>{" "}
            <b>{triLabel(n.breastfed_within_1h)}</b>
          </li>
        )}
      </ul>
      {alive && doses.length > 0 && (
        <div className={s.doses}>
          <span>Birth doses</span>
          <ul aria-label="Birth doses">
            {doses.map((d) => {
              const answer = n.birth_doses[d.code] ?? "";
              return (
                <li key={d.code} data-answer={answer}>
                  {d.label.split(",")[0]}{" "}
                  {doseAnswerLabel(answer).toLowerCase()}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {n.notes && <p className={s.babyNote}>{n.notes}</p>}
    </article>
  );
}

/**
 * The birth as recorded: when, where, how, who attended, what went wrong and each baby.
 * `head` is the card's title and its action, set above the summary.
 */
export function BirthCard({
  birth: b,
  zone,
  head,
}: {
  birth: BirthRecord;
  zone: string | null;
  head: ReactNode;
}) {
  const age = b.gestational_age_at_birth;
  return (
    <>
      <div>
        {head}
        <p className={s.born}>Born {formatZoned(b.delivered_at, zone)}</p>
        <ul className={s.bornFigs} aria-label="The birth in figures">
          <li>
            <span>Gestation at birth</span>
            <b>{age.display || NOT_RECORDED}</b>
          </li>
          <li>
            <span>After the birth</span>
            <b>
              {b.postnatal_day === null
                ? NOT_RECORDED
                : `Day ${b.postnatal_day}`}
            </b>
          </li>
          <li>
            <span>Estimated blood loss</span>
            <b>
              {b.estimated_blood_loss_ml === null
                ? NOT_RECORDED
                : `${b.estimated_blood_loss_ml} ml`}
            </b>
          </li>
        </ul>
        <ul className={s.birthFacts} aria-label="Where and how">
          <li>
            <span>Where:</span> {placeLabel(b.place)}
            {b.facility_name ? `, ${b.facility_name}` : ""}
          </li>
          <li>
            <span>How:</span> {modeLabel(b.mode)}
          </li>
          <li>
            <span>Attended by:</span> {attendantLabel(b.attended_by)}
          </li>
          {b.complications.length > 0 && (
            <li>
              <span>Complications:</span>{" "}
              {b.complications
                .map((c) =>
                  c === "other" && b.complications_other
                    ? b.complications_other
                    : complicationLabel(c)
                )
                .join("; ")}
            </li>
          )}
        </ul>
        {b.flags.map((flag) => (
          <p key={flag} className={s.birthFlag} role="note">
            {FLAG_TEXT[flag] ?? flag}
          </p>
        ))}
        {b.notes && <p className={s.birthNote}>{b.notes}</p>}
        <p className={s.recorded}>
          Recorded {formatZoned(b.created_at, zone)}
          {b.recorded_by ? ` by ${b.recorded_by.name}` : ""}
          {b.updated_by
            ? `, corrected by ${b.updated_by.name} ${formatZoned(b.updated_at, zone)}`
            : ""}
          .{" "}
          {b.is_editable
            ? `It can be corrected until ${formatZoned(b.editable_until, zone)}.`
            : "It can no longer be corrected."}
        </p>
      </div>
      <div className={s.babies}>
        {b.newborns.map((n) => (
          <Baby key={n.id} n={n} total={b.newborns.length} />
        ))}
      </div>
    </>
  );
}
