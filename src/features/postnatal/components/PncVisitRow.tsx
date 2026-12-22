"use client";

import { MapPin } from "lucide-react";

import { Face } from "@/shared/faces/Face";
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
import s from "./postnatal.module.css";

interface Fact {
  label: string;
  value: string;
}

/** What was measured and found at the visit; a finding nobody recorded is left out, never called normal. */
export function findings(v: PncVisit): Fact[] {
  const out: Fact[] = [];
  const add = (label: string, value: string) => out.push({ label, value });
  const r = v.reading;
  if (r && r.systolic_bp !== null && r.diastolic_bp !== null)
    add("Blood pressure", `${Number(r.systolic_bp)}/${Number(r.diastolic_bp)}`);
  if (r && r.heart_rate !== null && r.heart_rate !== undefined)
    add("Heart rate", `${Number(r.heart_rate)} bpm`);
  if (r && r.body_temp_f !== null && r.body_temp_f !== undefined)
    add("Temperature", `${Number(r.body_temp_f)} °F`);
  if (r && r.spo2 !== null && r.spo2 !== undefined)
    add("Oxygen", `${Number(r.spo2)}%`);
  if (v.weight_kg) add("Weight", `${Number(v.weight_kg)} kg`);
  if (v.uterus) add("Womb", uterusLabel(v.uterus));
  if (v.lochia) add("Lochia", lochiaLabel(v.lochia));
  if (v.perineum) add("Perineum", perineumLabel(v.perineum));
  if (v.breasts) add("Breasts", breastsLabel(v.breasts));
  if (v.breastfeeding) add("Feeding", feedingLabel(v.breastfeeding));
  if (v.mood) add("Mood", moodLabel(v.mood));
  return out;
}

function Facts({ list, label }: { list: Fact[]; label: string }) {
  return (
    <ul className={s.facts} aria-label={label}>
      {list.map((f) => (
        <li key={f.label}>
          <span>{f.label}</span> <b>{f.value}</b>
        </li>
      ))}
    </ul>
  );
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
  const after = afterBirth(v.postnatal);
  return (
    <article className={s.visit} aria-label={`Postnatal visit on ${when}`}>
      <div className={s.visitHead}>
        <h3>{when}</h3>
        <ul className={s.pills}>
          {v.contact_number ? <li>Contact {v.contact_number}</li> : null}
          {after && <li>{after}</li>}
          {v.location && (
            <li>
              <MapPin size={14} strokeWidth={1.9} aria-hidden />
              {v.location.name}
            </li>
          )}
        </ul>
        {canCorrect && (
          <span className={s.visitEnd}>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={onCorrect}
            >
              Correct
            </button>
          </span>
        )}
      </div>
      {list.length > 0 ? (
        <Facts list={list} label="Her findings" />
      ) : (
        <p className={s.line}>Nothing about her was recorded.</p>
      )}
      {v.newborn_checks.map((c) => {
        const baby = babies.find((b) => b.id === c.newborn);
        const who = baby ? babyName(baby, babies.length) : "Baby";
        const checks: Fact[] = [];
        if (c.weight_g !== null)
          checks.push({ label: "Weight", value: `${c.weight_g} g` });
        if (c.feeding !== "not_assessed")
          checks.push({
            label: "Feeding",
            value: newbornFeedingLabel(c.feeding),
          });
        if (c.cord !== "not_checked")
          checks.push({ label: "Cord", value: newbornCordLabel(c.cord) });
        if (c.jaundice !== "not_checked")
          checks.push({
            label: "Jaundice",
            value: newbornJaundiceLabel(c.jaundice),
          });
        if (c.danger_signs_checked)
          checks.push({
            label: "Danger signs",
            value:
              c.danger_signs_found.length > 0
                ? `Found: ${c.danger_signs_found.map((x) => signLabels[x] ?? x).join(", ")}`
                : "None found",
          });
        return (
          <section
            key={c.newborn}
            className={s.check}
            aria-label={`${who}'s check`}
          >
            <h4>{who}</h4>
            {checks.length > 0 ? (
              <Facts list={checks} label={`${who}'s findings`} />
            ) : (
              <p className={s.line}>Examined</p>
            )}
          </section>
        );
      })}
      {v.fp_counselling_done && (
        <p className={s.line}>
          Family-planning counselling given
          {v.fp_method_chosen
            ? `: she chose ${fpLabel(v.fp_method_chosen).toLowerCase()}`
            : ""}
        </p>
      )}
      {v.flags.map((fl) => (
        <p key={fl.code} className={s.flag} role="note">
          {fl.detail}
        </p>
      ))}
      {v.notes && <p className={s.line}>{v.notes}</p>}
      <p className={s.by}>
        {v.recorded_by && <Face kind="staff" id={v.recorded_by.id} size={26} />}
        <span>
          {v.recorded_by ? `Recorded by ${v.recorded_by.name}` : "Recorded"}
          {v.updated_by ? `, corrected by ${v.updated_by.name}` : ""}
        </span>
      </p>
    </article>
  );
}
