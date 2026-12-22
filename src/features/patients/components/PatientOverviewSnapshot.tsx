"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";

import { useDataBounds } from "@/features/data-bounds/hooks/useDataBounds";
import {
  useDevices,
  useReadings,
  useRiskHistory,
} from "@/features/monitoring/hooks/useMonitoring";
import {
  levelWord,
  pointsOf,
  shownValue,
  VITALS,
} from "@/features/monitoring/readingLevels";
import { readingAge, type RiskAssessment } from "@/features/monitoring/types";
import { AxisBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { countSince, readingsPerDay } from "../recordOverview";
import { AISummaryPanel } from "./AISummaryPanel";
import s from "./overview.module.css";

interface Props {
  patientId: string;
  pregnancyId: string | null;
  onViewReadings: () => void;
  onViewDevices: () => void;
}

const DAY = 86_400_000;

/** A plain helper: React's purity check flags the clock read inside a render. */
const clock = () => Date.now();

/**
 * The record's first page, three boxes side by side as in the first design:
 * what the AI makes of her readings, the last value of every vital, and how
 * often she is measured with the band she wears. Her readings over time and
 * the monthly averages are on Monitoring › Readings & risk.
 */
export function PatientOverviewSnapshot({
  patientId,
  pregnancyId,
  onViewReadings,
  onViewDevices,
}: Props) {
  const readingsQuery = useReadings(pregnancyId ?? undefined);
  const riskQuery = useRiskHistory(pregnancyId ?? undefined);
  const boundsQuery = useDataBounds({ level: "patient", id: patientId });
  const devicesQuery = useDevices();
  const [now] = useState(clock);

  const readings = useMemo(
    () => readingsQuery.data?.results ?? [],
    [readingsQuery.data]
  );
  const bounds = useMemo(
    () => boundsQuery.data?.results ?? [],
    [boundsQuery.data]
  );
  const assessments = useMemo(() => {
    const byReading = new Map<string, RiskAssessment>();
    for (const a of riskQuery.data?.history ?? [])
      if (a.reading && !byReading.has(a.reading.id))
        byReading.set(a.reading.id, a);
    return byReading;
  }, [riskQuery.data]);

  const latest = VITALS.map((spec) => ({
    spec,
    point: pointsOf(spec.key, readings, assessments, bounds).at(-1) ?? null,
  })).filter(
    ({ spec, point }) =>
      point !== null || (spec.key !== "spo2" && spec.key !== "respiratory_rate")
  );
  const perDay = readingsPerDay(readings, 14, now);
  const device = devicesQuery.data?.find(
    (d) => d.assigned_pregnancy === pregnancyId
  );
  // Never "no readings" when they simply could not be loaded.
  const state = !pregnancyId
    ? "Readings belong to an active pregnancy, and she has none now."
    : readingsQuery.isError
      ? "Her readings could not be loaded. Refresh to try again."
      : readings.length === 0
        ? "Nobody has recorded a reading for her yet."
        : null;
  const waiting = Boolean(pregnancyId) && readingsQuery.isPending;

  return (
    <div className={s.three}>
      <div className={s.ai}>
        <AISummaryPanel patientId={patientId} onViewReadings={onViewReadings} />
      </div>

      <section className={`mc-chart ${s.box}`} aria-label="Vitals snapshot">
        <div className="mc-chart-head">
          <h2 className="mc-chart-title">Vitals snapshot</h2>
          <span className={s.quiet}>Her last reading of each</span>
        </div>
        {waiting ? (
          <Loader kind="pulse" size="sm" label="Loading her readings" />
        ) : state ? (
          <p className="mc-chart-empty">{state}</p>
        ) : (
          <ul className={s.snap} aria-label="Last reading of each vital">
            {latest.map(({ spec: v, point }) => (
              <li
                key={v.key}
                className={s.snapTile}
                data-level={point ? (point.level ?? "none") : "missing"}
              >
                <span className={s.tileName}>{v.label}</span>
                <span className={s.snapValue}>
                  {point ? (
                    <>
                      {shownValue(point)} <small>{v.unit}</small>
                    </>
                  ) : (
                    "—"
                  )}
                </span>
                <span className={s.tileState}>
                  {point?.level && (
                    <>
                      <i aria-hidden />
                      {levelWord(point.level)}
                    </>
                  )}
                  {!point && "Not measured"}
                  {point &&
                    !point.level &&
                    readingAge(new Date(point.at).toISOString()).text}
                </span>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className={s.more} onClick={onViewReadings}>
          All readings and risk
          <ArrowRight size={17} strokeWidth={2} aria-hidden />
        </button>
      </section>

      <section className={`mc-chart ${s.box}`} aria-label="Reading activity">
        <div className="mc-chart-head">
          <h2 className="mc-chart-title">Reading activity</h2>
        </div>
        {waiting ? (
          <Loader kind="report" size="sm" label="Loading readings" />
        ) : readingsQuery.isError || !pregnancyId ? (
          <p className="mc-chart-empty">{state}</p>
        ) : (
          <>
            <p className="mc-chart-lead">
              <b>{countSince(readings, now - DAY)}</b> in the last 24 hours
            </p>
            <div className={s.activity}>
              <AxisBars
                label="Readings on each of the last 14 days"
                yLabel="Readings"
                height={210}
                legend
                series={[
                  { key: "readings", label: "Readings a day", tone: "main" },
                  { key: "today", label: "Today", tone: "lime" },
                ]}
                bars={perDay.map((d, i) => {
                  const date = new Date(d.at);
                  return {
                    key: String(d.at),
                    label:
                      (perDay.length - 1 - i) % 4
                        ? ""
                        : date.toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                          }),
                    title: date.toLocaleDateString("en-GB", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    }),
                    // Today in lime, so it stands apart from the days before.
                    parts: [
                      {
                        key: i === perDay.length - 1 ? "today" : "readings",
                        value: d.count,
                      },
                    ],
                  };
                })}
              />
            </div>
          </>
        )}
        <button type="button" className={s.more} onClick={onViewDevices}>
          {devicesQuery.isPending
            ? "Checking her band"
            : devicesQuery.isError
              ? "Her band could not be checked"
              : device
                ? `Band ${device.serial_number}`
                : "No band assigned"}
          <ArrowRight size={17} strokeWidth={2} aria-hidden />
        </button>
      </section>
    </div>
  );
}
