"use client";

import { useState } from "react";

import { useCalibrationReport } from "@/features/platform-admin/devices/hooks";
import type {
  AgreementStats,
  ScreeningResult,
} from "@/features/platform-admin/devices/types";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";

export const RESULT: Record<ScreeningResult, { label: string; badge: string }> =
  {
    pass: { label: "Passes the screening", badge: "mc-badge mc-badge-stable" },
    fail: { label: "Does not pass", badge: "mc-badge mc-badge-high" },
    insufficient_data: {
      label: "Not enough data to judge",
      badge: "mc-badge mc-badge-neutral",
    },
  };

const num = (v: number | null | undefined, unit: string) =>
  v === null || v === undefined ? "—" : `${v} ${unit}`;

export function Measure({
  title,
  unit,
  s,
}: {
  title: string;
  unit: string;
  s: AgreementStats;
}) {
  const c = s.criterion_1;
  const pct = (k: string) =>
    s.within?.[k] === null || s.within?.[k] === undefined
      ? "—"
      : `${s.within[k]}%`;
  return (
    <Card>
      <CardHeader>
        <h3 className="mc-card-title">{title}</h3>
      </CardHeader>
      <CardBody>
        <div className="mc-pairs">
          <Pair label="Pairs" value={String(s.n)} />
          <Pair label="Average difference" value={num(s.bias, unit)} />
          <Pair label="Spread (SD)" value={num(s.sd, unit)} />
          <Pair
            label="95% limits of agreement"
            value={
              s.loa_lower === null || s.loa_upper === null
                ? null
                : `${s.loa_lower} to ${s.loa_upper} ${unit}`
            }
          />
          <Pair
            label="Average size of a difference"
            value={num(s.mean_abs_diff, unit)}
          />
          <Pair
            label={`Within 5 / 10 / 15 ${unit}`}
            value={`${pct("5")} / ${pct("10")} / ${pct("15")}`}
          />
          {c ? (
            <Pair
              label="Standard, criterion 1"
              value={
                c.met === true
                  ? "Met"
                  : c.met === false
                    ? `Not met${c.reason ? `: ${c.reason}` : ""}`
                    : `Not judged${c.reason ? `: ${c.reason}` : ""}`
              }
            />
          ) : (
            <Pair label="Standard" value="Reported, not judged" />
          )}
        </div>
      </CardBody>
    </Card>
  );
}

/**
 * How bands of one model agree with the reference cuffs hospitals recorded,
 * across every hospital. Counts and statistics only: no check, patient or
 * hospital is named. A screening, never a validation.
 */
export function CalibrationReportCard({ id }: { id: string }) {
  const [firmware, setFirmware] = useState("");
  const { data, isPending, isError, error } = useCalibrationReport(
    id,
    firmware
  );

  return (
    <Card style={{ marginBottom: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Cuff agreement</h2>
          <p className="mc-card-sub">
            Band readings against the cuffs hospitals measured beside them,
            across every hospital.
          </p>
        </div>
        {data && data.firmware_seen.length > 0 && (
          <div>
            <label className="mc-label" htmlFor="cr-firmware">
              Firmware
            </label>
            <SelectField
              id="cr-firmware"
              className="mc-input"
              value={firmware}
              onChange={(e) => setFirmware(e.target.value)}
            >
              <option value="">All versions together</option>
              {data.firmware_seen.map((f) => (
                <option key={f.firmware || "none"} value={f.firmware}>
                  {f.firmware || "No version reported"} ({f.checks})
                </option>
              ))}
            </SelectField>
          </div>
        )}
      </CardHeader>
      <CardBody>
        {isPending ? (
          <div className="mc-rows">
            <RowSkeleton count={3} variant="plain" />
          </div>
        ) : isError ? (
          <div className="mc-alert mc-alert-error" role="alert">
            {error?.message ?? "The report could not be loaded."}
          </div>
        ) : (
          <>
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <span className={RESULT[data.screening_result].badge}>
                {RESULT[data.screening_result].label}
              </span>
              {data.firmware_pooled && (
                <span className="mc-hint">
                  Every firmware version pooled. An approval is always for one
                  version.
                </span>
              )}
            </div>
            <p style={{ margin: "10px 0", fontSize: 13.5, lineHeight: 1.5 }}>
              {data.standard.statement}
            </p>
            <p className="mc-hint" style={{ marginTop: 0 }}>
              {data.standard.name}. Differences are band minus cuff.{" "}
              {data.counts.checks} checks from {data.counts.hospitals}{" "}
              {data.counts.hospitals === 1 ? "hospital" : "hospitals"} (
              {data.counts.matched} matched, {data.counts.unmatched} not yet
              matched, {data.counts.voided} voided). {data.counts.bp_pairs}{" "}
              blood pressure pairs from {data.counts.bp_subjects} women;{" "}
              {data.counts.heart_rate_pairs} heart rate pairs.
              {data.bp_gap_seconds.median !== null && (
                <>
                  {" "}
                  Time between band and cuff: median{" "}
                  {data.bp_gap_seconds.median} s, longest{" "}
                  {data.bp_gap_seconds.max} s.
                </>
              )}
            </p>
            <div className="mc-grid-even" style={{ marginBottom: 0 }}>
              <Measure title="Systolic" unit="mmHg" s={data.systolic} />
              <Measure title="Diastolic" unit="mmHg" s={data.diastolic} />
              <Measure title="Heart rate" unit="bpm" s={data.heart_rate} />
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}
