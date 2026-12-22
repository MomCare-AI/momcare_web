"use client";

import Link from "next/link";
import { BellRing } from "lucide-react";

import { stamp } from "@/features/daily-work/when";
import { Face } from "@/shared/faces/Face";

import type { SymptomReport } from "../types";
import {
  SEVERITY_BADGE,
  SEVERITY_LABEL,
  snapshotValues,
  SOURCE_WORDS,
} from "../words";
import s from "./symptoms.module.css";

export function SymptomRow({
  r,
  showPatient,
}: {
  r: SymptomReport;
  showPatient: boolean;
}) {
  const snap = r.vitals_snapshot;
  const values = snap ? snapshotValues(snap) : [];
  return (
    <div className={s.report} data-alone={!showPatient || undefined}>
      {showPatient && <Face id={r.patient_id} size={46} />}
      <div>
        <div className={s.head}>
          {showPatient && (
            <Link
              href={`/dashboard/patients/${r.patient_id}`}
              className={s.name}
            >
              {r.patient_name}
            </Link>
          )}
          <span className={`mc-badge ${SEVERITY_BADGE[r.severity]}`}>
            {SEVERITY_LABEL[r.severity]}
          </span>
          <time dateTime={r.reported_at}>{stamp(r.reported_at)}</time>
        </div>
        <p className={s.signs}>
          {r.signs.length > 0
            ? r.signs.map((x) => x.label_en).join(", ")
            : "A note, no danger sign chosen"}
        </p>
        {r.note && <p className={s.quote}>She wrote: “{r.note}”</p>}
        {r.alert_id && (
          <Link href="/dashboard/alerts" className={s.alert}>
            <BellRing size={16} strokeWidth={1.9} aria-hidden />
            Alert {r.alert_status ?? ""}
            {r.alert_level ? ` (${r.alert_level})` : ""}
          </Link>
        )}
      </div>
      <div className={s.reading}>
        {snap ? (
          <>
            Her latest reading then ({stamp(snap.recorded_at)}
            {SOURCE_WORDS[snap.source] ? `, ${SOURCE_WORDS[snap.source]}` : ""})
            {snap.final_risk_level ? ` · scored ${snap.final_risk_level}` : ""}
            {values.length > 0 ? (
              <ul className={s.values}>
                {values.map((v) => (
                  <li key={v.key}>
                    {v.label}
                    <b>{v.value}</b>
                  </li>
                ))}
              </ul>
            ) : (
              ": no values"
            )}
          </>
        ) : (
          "She had no reading yet when she reported."
        )}
      </div>
    </div>
  );
}
