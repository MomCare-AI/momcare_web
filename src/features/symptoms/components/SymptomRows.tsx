"use client";

import Link from "next/link";

import { formatDateTime } from "@/shared/lib/formatDateTime";

import type { SymptomReport } from "../types";
import {
  SEVERITY_BADGE,
  SEVERITY_LABEL,
  snapshotValues,
  SOURCE_WORDS,
} from "../words";

export function SymptomRow({
  r,
  showPatient,
}: {
  r: SymptomReport;
  showPatient: boolean;
}) {
  const snap = r.vitals_snapshot;
  return (
    <div
      className="mc-row"
      style={{ alignItems: "flex-start", flexWrap: "wrap" }}
    >
      <div className="mc-row-main">
        <div className="mc-row-title">
          {r.signs.length > 0
            ? r.signs.map((s) => s.label_en).join(", ")
            : "A note, no danger sign chosen"}
        </div>
        <div className="mc-row-meta">
          {showPatient && (
            <>
              <Link href={`/dashboard/patients/${r.patient_id}`}>
                {r.patient_name}
              </Link>
              {" · "}
            </>
          )}
          {formatDateTime(r.reported_at)}
        </div>
        {r.note && (
          <div
            className="mc-row-meta"
            style={{
              marginTop: 6,
              paddingLeft: 10,
              borderLeft: "2px solid var(--c-border)",
              color: "var(--c-body)",
            }}
          >
            She wrote: “{r.note}”
          </div>
        )}
        <div className="mc-row-meta" style={{ marginTop: 4 }}>
          {snap
            ? `Her latest reading then (${formatDateTime(snap.recorded_at)}${SOURCE_WORDS[snap.source] ? `, ${SOURCE_WORDS[snap.source]}` : ""}): ${
                snapshotValues(snap).join(", ") || "no values"
              }${snap.final_risk_level ? ` · scored ${snap.final_risk_level}` : ""}`
            : "She had no reading yet when she reported."}
        </div>
        {r.alert_id && (
          <div className="mc-row-meta" style={{ marginTop: 4 }}>
            <Link href="/dashboard/alerts">
              Alert {r.alert_status ?? ""}
              {r.alert_level ? ` (${r.alert_level})` : ""}
            </Link>
          </div>
        )}
      </div>
      <span
        className={`mc-badge ${SEVERITY_BADGE[r.severity]}`}
        style={{ flex: "none" }}
      >
        {SEVERITY_LABEL[r.severity]}
      </span>
    </div>
  );
}
