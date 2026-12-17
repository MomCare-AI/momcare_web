"use client";

import { useState } from "react";
import { Activity } from "lucide-react";

import {
  canonicalLevel,
  riskBadgeClass,
  riskLabel,
} from "@/features/monitoring/types";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { formatDay } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useSnapshotReadings, useTransferredOne } from "../hooks";
import type { SnapshotReading, TransferredRecord } from "../types";
import { REASONS } from "../words";

/** The record sections whose contents stay in the sender's copy, shown as how many entries it holds. */
const SECTIONS: { key: string; label: string }[] = [
  { key: "alerts", label: "Alerts" },
  { key: "care_plans", label: "Care plans" },
  { key: "documents", label: "Documents (the files went with her)" },
  { key: "lab_results", label: "Lab results" },
  { key: "lab_reviews", label: "Lab reports" },
  { key: "symptom_reports", label: "Symptom reports" },
  { key: "medication_schedules", label: "Medicine reminders" },
  { key: "instructions", label: "Instructions" },
  { key: "appointments", label: "Appointments" },
  { key: "monitoring_notes", label: "Clinical notes" },
  { key: "data_bounds", label: "Custom limits" },
  { key: "consents", label: "Consents" },
  { key: "emergency_contacts", label: "Emergency contacts" },
  { key: "clinical_visits", label: "Antenatal visits" },
  { key: "births", label: "Births" },
];

const count = (record: TransferredRecord, key: string): number | null => {
  const v = record[key];
  return Array.isArray(v) ? v.length : null;
};

const num = (v: unknown) =>
  v === null || v === undefined || v === "" ? "–" : String(v);

function Readings({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error } = useSnapshotReadings(id, page);
  const line = (r: SnapshotReading) => {
    const d = r.data;
    return [
      d.systolic_bp != null || d.diastolic_bp != null
        ? `BP ${num(d.systolic_bp)}/${num(d.diastolic_bp)}`
        : null,
      d.heart_rate != null ? `HR ${d.heart_rate}` : null,
      d.body_temp_f != null ? `Temp ${d.body_temp_f} °F` : null,
      d.hemoglobin != null ? `Hb ${d.hemoglobin}` : null,
      d.blood_glucose != null ? `Glucose ${d.blood_glucose}` : null,
      d.spo2 != null ? `SpO₂ ${d.spo2}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
  };
  return (
    <Card>
      <CardHeader>
        <h2 className="mc-card-title">Readings</h2>
        <p className="mc-card-sub">
          Newest first, each with the risk result it had at the time. Nothing
          after the transfer is here.
        </p>
      </CardHeader>
      {isPending ? (
        <CardBody>
          <RowSkeleton count={3} variant="plain" />
        </CardBody>
      ) : isError ? (
        <CardBody>
          <EmptyState
            title="Could not load the readings"
            text={
              error instanceof Error ? error.message : "Try again in a moment."
            }
          />
        </CardBody>
      ) : data.results.length === 0 ? (
        <CardBody>
          <EmptyState
            icon={<Activity size={20} strokeWidth={1.9} aria-hidden />}
            title="No readings"
            text="She had no readings when she was transferred."
          />
        </CardBody>
      ) : (
        <div className="mc-rows">
          {data.results.map((r) => (
            <div key={r.id} className="mc-row">
              <div className="mc-row-main">
                <div className="mc-row-title tabular-nums">
                  {formatDateTime(r.data.recorded_at ?? r.occurred_at)}
                </div>
                <div className="mc-row-meta">{line(r) || "No values"}</div>
              </div>
              {r.data.risk ? (
                // The copy keeps the stored level, lowercase ("high"); the
                // badge compared it with "High" and showed every reading
                // green (local e2e audit, 17 Dec).
                <span
                  className={riskBadgeClass(
                    canonicalLevel(r.data.risk.final_risk_level)
                  )}
                >
                  {riskLabel(canonicalLevel(r.data.risk.final_risk_level))}
                </span>
              ) : (
                <span className="mc-badge mc-badge-neutral">Not scored</span>
              )}
            </div>
          ))}
        </div>
      )}
      {data && data.total_pages > 1 && (
        <div className="border-t border-[var(--c-border-soft)] px-5 pb-3.5">
          <Pager
            page={page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={setPage}
          />
        </div>
      )}
    </Card>
  );
}

/** A patient who has moved to another hospital: what this hospital held, frozen, with no way to change it. */
export function TransferredPatientView({ id }: { id: string }) {
  const { data, isPending, isError, error } = useTransferredOne(id);
  if (isPending) return <RowSkeleton count={4} />;
  if (isError) {
    return (
      <EmptyState
        title="Could not load this record"
        text={
          error instanceof Error
            ? error.message
            : "It may belong to another hospital."
        }
      />
    );
  }
  const r = data.record;
  const p = r.patient;
  const reason =
    REASONS.find((x) => x.value === r.transfer?.reason)?.label ??
    r.transfer?.reason;
  return (
    <>
      <PageHeader
        title={data.patient_name}
        description={
          <>
            Moved to {data.transferred_to_name} on{" "}
            {formatDateTime(data.transferred_at)}. This is a read-only copy of
            what this hospital held up to then: nothing after it, and nothing
            here can be changed.
          </>
        }
        actions={
          <span className="mc-badge mc-badge-neutral">
            Transferred out · read-only
          </span>
        }
      />

      {p && (
        <Card>
          <CardHeader>
            <h2 className="mc-card-title">Who she is</h2>
          </CardHeader>
          <CardBody>
            <div className="mc-row-meta" style={{ lineHeight: 1.7 }}>
              {[
                p.date_of_birth ? `Born ${formatDay(p.date_of_birth)}` : null,
                p.national_id ? `ID ${p.national_id}` : null,
                p.mrn ? `Your MRN ${p.mrn}` : null,
                p.phone || null,
                p.blood_group ? `Blood group ${p.blood_group}` : null,
                [p.address?.city, p.address?.state, p.address?.country]
                  .filter(Boolean)
                  .join(", ") || null,
                p.location?.name ? `Branch ${p.location.name}` : null,
                p.enrolled_at
                  ? `Enrolled ${formatDateTime(p.enrolled_at)}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
          </CardBody>
        </Card>
      )}

      {(r.pregnancies ?? []).length > 0 && (
        <div className="mt-4">
          <Card>
            <CardHeader>
              <h2 className="mc-card-title">Pregnancies</h2>
            </CardHeader>
            <div className="mc-rows">
              {(r.pregnancies ?? []).map((g) => (
                <div key={g.id} className="mc-row">
                  <div className="mc-row-main">
                    <div className="mc-row-title">
                      {g.status}
                      {g.edd ? ` · due ${formatDay(g.edd)}` : ""}
                    </div>
                    <div className="mc-row-meta">
                      {[
                        g.gravida != null ? `Gravida ${g.gravida}` : null,
                        g.para != null ? `Para ${g.para}` : null,
                        g.care_team
                          ? `Care team then: ${
                              [
                                g.care_team.provider,
                                g.care_team.nurse,
                                g.care_team.care_manager,
                              ]
                                .filter(Boolean)
                                .join(", ") || "none assigned"
                            }`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {r.risk_summary && (
        <div className="mt-4">
          <Card>
            <CardHeader>
              <h2 className="mc-card-title">Risk results</h2>
            </CardHeader>
            <CardBody>
              <p className="text-[14px] leading-relaxed text-[var(--c-ink)]">
                {r.risk_summary.assessment_count} assessments:{" "}
                {r.risk_summary.by_final_level.low} low,{" "}
                {r.risk_summary.by_final_level.medium} medium,{" "}
                {r.risk_summary.by_final_level.high} high.
                {r.risk_summary.latest
                  ? ` The last, on ${formatDateTime(r.risk_summary.latest.assessed_at)}, was ${riskLabel(canonicalLevel(r.risk_summary.latest.final_risk_level)).toLowerCase()}.`
                  : ""}
              </p>
            </CardBody>
          </Card>
        </div>
      )}

      <div className="mt-4">
        <Card>
          <CardHeader>
            <h2 className="mc-card-title">What the copy holds</h2>
          </CardHeader>
          <div className="mc-rows">
            {SECTIONS.map((s) => ({ ...s, n: count(r, s.key) }))
              .filter((s) => s.n !== null)
              .map((s) => (
                <div key={s.key} className="mc-row">
                  <div className="mc-row-main">
                    <div className="mc-row-title">{s.label}</div>
                  </div>
                  <span className="mc-badge mc-badge-neutral">{s.n}</span>
                </div>
              ))}
          </div>
        </Card>
      </div>

      {r.transfer && (
        <div className="mt-4">
          <Card>
            <CardHeader>
              <h2 className="mc-card-title">The transfer</h2>
            </CardHeader>
            <CardBody>
              <p className="text-[14px] leading-relaxed text-[var(--c-ink)]">
                To {r.transfer.to_hospital}: {reason}. Asked by{" "}
                {r.transfer.requested_by} on{" "}
                {formatDateTime(r.transfer.requested_at)}.
              </p>
              {r.transfer.note && (
                <p className="mc-hint" style={{ marginTop: 8 }}>
                  Referral note: “{r.transfer.note}”
                </p>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      <div className="mt-4">
        <Readings id={id} />
      </div>
    </>
  );
}
