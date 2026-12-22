"use client";

import { useState } from "react";

import { useCalibrationReport } from "@/features/platform-admin/devices/hooks";
import type {
  AgreementStats,
  CalibrationReport,
  ScreeningResult,
} from "@/features/platform-admin/devices/types";
import {
  Facts,
  Figures,
  LoadError,
  NoChart,
  Panel,
  Row,
} from "@/features/platform-admin/ui/parts";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { AxisBars, type AxisBar } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { Pair } from "@/shared/ui/Pair";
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

const tenth = (v: number) => Math.round(v * 10) / 10;

/** "Within 5, 10, 15" each count the ones before; here every pair is in one band only. */
export function distanceBars(report: CalibrationReport): AxisBar[] {
  return (
    [
      ["systolic", "Systolic", report.systolic],
      ["diastolic", "Diastolic", report.diastolic],
      ["heart_rate", "Heart rate", report.heart_rate],
    ] as const
  ).flatMap(([key, label, s]) => {
    const [five, ten, fifteen] = ["5", "10", "15"].map((k) => s.within?.[k]);
    if (five == null || ten == null || fifteen == null) return [];
    return [
      {
        key,
        label,
        parts: [
          { key: "5", value: tenth(five) },
          { key: "10", value: tenth(ten - five) },
          { key: "15", value: tenth(fifteen - ten) },
          { key: "more", value: tenth(100 - fifteen) },
        ],
      },
    ];
  });
}

/**
 * How bands of one model agree with the reference cuffs hospitals recorded,
 * across every hospital. Counts and statistics only: no check, patient or
 * hospital is named. A screening, never a validation.
 */
export function CalibrationReportCard({ id }: { id: string }) {
  const [firmware, setFirmware] = useState("");
  const { data, isPending, isError, error, refetch } = useCalibrationReport(
    id,
    firmware
  );

  if (isPending)
    return (
      <Panel title="Cuff agreement">
        <Loader kind="band" label="Comparing bands with cuffs" />
      </Panel>
    );
  if (isError)
    return (
      <Panel title="Cuff agreement">
        <LoadError
          title="Could not load the report"
          message={error?.message}
          onRetry={() => void refetch()}
        />
      </Panel>
    );

  const { counts, standard, bp_gap_seconds: gap } = data;
  const bars = distanceBars(data);

  return (
    <>
      <Row>
        <Panel
          title="Cuff agreement"
          sub="Band readings against the cuffs hospitals measured beside them, across every hospital."
          tools={
            data.firmware_seen.length > 0 && (
              <span className="flex items-center gap-2.5 text-sm">
                <label htmlFor="cr-firmware">Firmware</label>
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
              </span>
            )
          }
        >
          <div className="mc-chart-split">
            <Figures
              items={[
                {
                  label: counts.checks === 1 ? "check" : "checks",
                  value: String(counts.checks),
                },
                { label: "matched", value: String(counts.matched) },
                {
                  label: counts.hospitals === 1 ? "hospital" : "hospitals",
                  value: String(counts.hospitals),
                },
              ]}
            />
            {bars.length === 0 ? (
              <NoChart>No band reading has been matched to a cuff yet.</NoChart>
            ) : (
              <AxisBars
                label="How far bands are from the cuff"
                yLabel="% of pairs, by how far the band is from the cuff"
                xLabel="mmHg for blood pressure, bpm for heart rate"
                height={210}
                series={[
                  { key: "5", label: "Within 5", tone: "main" },
                  { key: "10", label: "5 to 10", tone: "soft" },
                  { key: "15", label: "10 to 15", tone: "lime" },
                  { key: "more", label: "Over 15", tone: "ink" },
                ]}
                bars={bars}
              />
            )}
          </div>
        </Panel>

        <Panel
          title="Screening"
          tools={
            <span className={RESULT[data.screening_result].badge}>
              {RESULT[data.screening_result].label}
            </span>
          }
        >
          <p style={{ margin: "0 0 18px", lineHeight: 1.5 }}>
            {standard.statement}
          </p>
          <Facts
            columns={1}
            items={[
              { label: "Standard", value: standard.name },
              {
                label: "Blood pressure",
                value: `${counts.bp_pairs} pairs from ${counts.bp_subjects} women`,
              },
              {
                label: "Heart rate",
                value: `${counts.heart_rate_pairs} pairs`,
              },
              {
                label: "Not used",
                value: `${counts.unmatched} not yet matched, ${counts.voided} voided`,
              },
              ...(gap.median !== null
                ? [
                    {
                      label: "Time between band and cuff",
                      value: `Median ${gap.median} s, longest ${gap.max} s`,
                    },
                  ]
                : []),
            ]}
          />
          <p className="mc-hint" style={{ margin: "16px 0 0" }}>
            Differences are band minus cuff.
            {data.firmware_pooled &&
              " Every firmware version pooled. An approval is always for one version."}
          </p>
        </Panel>
      </Row>
      <Row split="three">
        <Measure title="Systolic" unit="mmHg" s={data.systolic} />
        <Measure title="Diastolic" unit="mmHg" s={data.diastolic} />
        <Measure title="Heart rate" unit="bpm" s={data.heart_rate} />
      </Row>
    </>
  );
}
