"use client";

import { BandWindowNote } from "@/features/monitoring/components/BandWindowNote";
import { useMemo, useState } from "react";
import {
  Download,
  Expand,
  List,
  LineChart as LineChartIcon,
  Plus,
} from "lucide-react";

import { useDataBounds } from "@/features/data-bounds/hooks/useDataBounds";
import type { EffectiveBound } from "@/features/data-bounds/types";
import {
  useReadings,
  useReadingStatistics,
  useRiskHistory,
} from "@/features/monitoring/hooks/useMonitoring";
import { RiskBadge } from "@/features/monitoring/components/RiskBadge";
import { levelOf, VITALS } from "@/features/monitoring/readingLevels";
import type { ReadingPeriod } from "@/features/monitoring/api";
import { ScoreResult } from "@/features/monitoring/components/ScoreVitalsForm";
import {
  seriesFor,
  VITAL_SERIES,
  VitalsChart,
  type SeriesKey,
  type VitalSeries,
} from "@/features/monitoring/components/VitalsChart";
import { usePatient } from "../hooks/usePatients";
import { AddReadingModal } from "./AddReadingModal";
import { AISummaryPanel } from "./AISummaryPanel";
import { AverageVitalSummary } from "./AverageVitalSummary";
import { PatientQuickLogPanel } from "./PatientQuickLogPanel";
import {
  riskLabel,
  riskRank,
  VITAL_METRICS,
  vitalValue,
  type RiskAssessment,
  type RiskHistory,
  type RiskLevel,
  type VitalMetric,
  type VitalReading,
} from "@/features/monitoring/types";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { Modal } from "@/shared/ui/Modal";
import { Select } from "@/shared/ui/Select";
import { LoadingLines } from "./LoadingLines";
import s from "./readings.module.css";
import c from "./categories.module.css";

type Range = "2d" | "1w" | "1m" | "3m" | "6m";

/** A plain helper, not called directly in a component/hook body — the
 *  established pattern this codebase already uses for other `Date.now()`
 *  reads (`timeAgo`, `readingAge`), since React's purity check flags an
 *  impure call made directly inside a component or memo callback. */
function rangeCutoff(days: number): number {
  return Date.now() - days * 24 * 60 * 60 * 1000;
}

/** The vitals with clinical categories, in the order their lines are listed
 *  under the graph. Stress and activity scores have none. */
const CATEGORY_ORDER: VitalMetric[] = [
  "blood_pressure",
  "heart_rate",
  "body_temp_f",
  "blood_glucose",
  "hemoglobin",
];

const RANGE_OPTIONS: { value: Range; label: string; days: number }[] = [
  { value: "2d", label: "2 Days", days: 2 },
  { value: "1w", label: "1 Week", days: 7 },
  { value: "1m", label: "1 Month", days: 30 },
  { value: "3m", label: "3 Months", days: 90 },
  { value: "6m", label: "6 Months", days: 180 },
];

/** The chart's own range, mapped to the statistics endpoint's preset window
 *  codes (`vitals/services.py::READING_PERIODS`) — same day counts, just the
 *  backend's own names instead of this panel's short ones. */
const PERIOD_BY_RANGE: Record<Range, ReadingPeriod> = {
  "2d": "2_days",
  "1w": "1_week",
  "1m": "1_month",
  "3m": "3_months",
  "6m": "6_months",
};

/**
 * Largest-remainder rounding: whole-number percentages that sum to exactly
 * 100 (or 0 if every count is 0), rather than naive per-item rounding, which
 * can drift a point above or below 100 and make a "this adds up to 100%" bar
 * visibly lie.
 */
function allocatePercentages(counts: number[]): number[] {
  const total = counts.reduce((sum, c) => sum + c, 0);
  if (total === 0) return counts.map(() => 0);
  const raw = counts.map((c) => (c / total) * 100);
  const floors = raw.map(Math.floor);
  const remainder = 100 - floors.reduce((sum, f) => sum + f, 0);
  const byFraction = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  const result = [...floors];
  for (let k = 0; k < remainder && k < byFraction.length; k++) {
    result[byFraction[k].i] += 1;
  }
  return result;
}

/**
 * How serious one reading was, from real data only, in this order:
 * - the AI model's assessment of that very reading, when it scored it;
 * - otherwise the worst of its vitals against this patient's normal ranges
 *   (the same comparison the Overview's vitals snapshot makes), labelled as
 *   coming from the ranges so it is never read as the model's answer;
 * - otherwise nothing: "Not assessed". A level is never guessed.
 * `bounds` is null while the ranges are loading or could not be loaded.
 */
type ReadingRisk =
  | { from: "model" | "ranges"; level: RiskLevel }
  | { from: "none" }
  | { from: "loading" | "failed" };

function readingRisk(
  r: VitalReading,
  assessment: RiskAssessment | undefined,
  bounds: EffectiveBound[] | null,
  boundsFailed: boolean
): ReadingRisk {
  if (assessment?.final_risk_level)
    return { from: "model", level: assessment.final_risk_level };
  if (bounds === null) return { from: boundsFailed ? "failed" : "loading" };
  let worst: RiskLevel | null = null;
  for (const v of VITALS) {
    const level = levelOf(v.key, r, undefined, bounds);
    if (level && riskRank(level) > riskRank(worst)) worst = level;
  }
  return worst ? { from: "ranges", level: worst } : { from: "none" };
}

/** The model's assessment of each reading it scored, by reading. */
function assessmentsByReading(
  risk: RiskHistory | undefined
): Map<string, RiskAssessment> {
  const byReading = new Map<string, RiskAssessment>();
  const all = [risk?.current, ...(risk?.history ?? [])];
  for (const a of all)
    if (a?.reading && !byReading.has(a.reading.id))
      byReading.set(a.reading.id, a);
  return byReading;
}

function riskText(risk: ReadingRisk): string {
  switch (risk.from) {
    case "model":
      return `${riskLabel(risk.level)} (AI model)`;
    case "ranges":
      return `${riskLabel(risk.level)} (normal ranges)`;
    case "none":
      return "Not assessed";
    default:
      return "Not checked";
  }
}

function RiskCell({ risk }: { risk: ReadingRisk }) {
  switch (risk.from) {
    case "model":
      return <RiskBadge level={risk.level} />;
    case "ranges":
      return <RiskBadge level={risk.level} suffix="ranges" />;
    case "none":
      return <span className="mc-dtable-sub">Not assessed</span>;
    case "loading":
      return <span className="mc-dtable-sub">Checking…</span>;
    default:
      // The ranges could not be loaded: say so, never "Not assessed".
      return <span className="mc-dtable-sub">Ranges unavailable</span>;
  }
}

function toCsv(
  readings: VitalReading[],
  metric: VitalMetric,
  risk: (r: VitalReading) => string
): string {
  const spec = VITAL_METRICS.find((m) => m.metric === metric)!;
  const header = spec.secondaryField
    ? `Recorded at,${spec.label} (systolic),${spec.label} (diastolic),Source,Risk level\n`
    : `Recorded at,${spec.label},Source,Risk level\n`;
  const rows = readings
    .map((r) => {
      const value = vitalValue(r, spec.field);
      const secondary = spec.secondaryField
        ? vitalValue(r, spec.secondaryField)
        : null;
      const cells = spec.secondaryField
        ? [
            r.recorded_at,
            value ?? "",
            secondary ?? "",
            r.source_display,
            risk(r),
          ]
        : [r.recorded_at, value ?? "", r.source_display, risk(r)];
      return cells.join(",");
    })
    .join("\n");
  return header + rows;
}

/** One column per vital, the blood-pressure pair counting as one. */
const ALL_VITAL_COLUMNS = VITAL_METRICS.map((m) => ({
  key: m.metric,
  title: m.metric === "blood_pressure" ? "Blood pressure" : m.label,
  spec: m,
}));

function allVitalsCell(
  r: VitalReading,
  spec: (typeof VITAL_METRICS)[number]
): string {
  const value = vitalValue(r, spec.field);
  if (value === null) return "—";
  if (spec.secondaryField) {
    const secondary = vitalValue(r, spec.secondaryField);
    return `${value}/${secondary ?? "—"} ${spec.unit}`;
  }
  return `${value} ${spec.unit}`;
}

function toAllVitalsCsv(
  readings: VitalReading[],
  risk: (r: VitalReading) => string
): string {
  const header = `Recorded at,${ALL_VITAL_COLUMNS.map((c) => c.title).join(",")},Source,Risk level\n`;
  const rows = readings
    .map((r) =>
      [
        r.recorded_at,
        ...ALL_VITAL_COLUMNS.map((c) => allVitalsCell(r, c.spec)),
        r.source_display,
        risk(r),
      ].join(",")
    )
    .join("\n");
  return header + rows;
}

/** The graph's legend, as tick boxes: each line's colour and name, and a box
 *  to draw or hide it. */
function SeriesTicks({
  series,
  shown,
  onToggle,
}: {
  series: VitalSeries[];
  shown: Partial<Record<SeriesKey, boolean>>;
  onToggle: (key: SeriesKey, on: boolean) => void;
}) {
  return (
    <div className={s.ticks} role="group" aria-label="Lines on the graph">
      {series.map((line) => (
        <label key={line.key} className={s.tick}>
          <input
            type="checkbox"
            checked={shown[line.key] ?? true}
            onChange={(e) => onToggle(line.key, e.target.checked)}
            style={{ accentColor: line.colour }}
          />
          <span
            className={s.swatch}
            style={{ background: line.colour }}
            aria-hidden
          />
          {line.label}
        </label>
      ))}
    </div>
  );
}

function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

interface Props {
  patientId: string;
  patientLocationName?: string;
  pregnancyId: string;
  patientName: string;
}

/**
 * The dedicated Readings tab — time range, per-vital chart/table, and a
 * real category breakdown (see `CATEGORY_FIELD` above), adapted from the
 * reference platform's own Readings screen. Both `useReadings` and
 * `useRiskHistory` fetch their usual capped window (200 readings / 50
 * assessments) and this panel filters client-side by the selected range —
 * the same honest tradeoff already used for the Governance/Patients tables:
 * accurate within the cap, but a very actively-monitored patient's oldest
 * readings in a wide range wouldn't show. No new endpoint exists or is
 * needed for any of this.
 */
export function PatientReadingsPanel({
  patientId,
  patientLocationName,
  pregnancyId,
  patientName,
}: Props) {
  const [range, setRange] = useState<Range>("1m");
  const [metric, setMetric] = useState<VitalMetric>("blood_pressure");
  // Opens as a table of every vital. The graph shows one vital, or every
  // vital on one chart with a tick box per line.
  const [view, setView] = useState<"chart" | "table">("table");
  const [allVitals, setAllVitals] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showChartModal, setShowChartModal] = useState(false);
  // The lines the graph draws, by tick box. "All vitals" starts with the ones
  // on blood pressure's scale; haemoglobin, breathing and the two scores
  // would lie flat along the bottom of it, so they start unticked.
  const [shown, setShown] = useState<Partial<Record<SeriesKey, boolean>>>(() =>
    Object.fromEntries(VITAL_SERIES.map((s) => [s.key, s.sharesScale]))
  );

  // The patient page already holds this in the query cache, so it costs no
  // extra request.
  const patientQuery = usePatient(patientId);
  const readingsQuery = useReadings(pregnancyId);
  const riskQuery = useRiskHistory(pregnancyId);
  // This patient's normal ranges, for readings the model did not score. The
  // Overview asks for the same ones, so this is usually already cached.
  const boundsQuery = useDataBounds({ level: "patient", id: patientId });

  // Every vital's category breakdown at once, independent of which one the
  // chart above happens to be showing — four calls because the backend
  // groups blood pressure and heart rate under one `reading_type`, not five.
  const period = PERIOD_BY_RANGE[range];
  const bpStats = useReadingStatistics(pregnancyId, "blood_pressure", period);
  const tempStats = useReadingStatistics(pregnancyId, "temperature", period);
  const glucoseStats = useReadingStatistics(
    pregnancyId,
    "blood_glucose",
    period
  );
  const hemoglobinStats = useReadingStatistics(
    pregnancyId,
    "hemoglobin",
    period
  );

  // Which vitals have readings in this range, from the statistics counts,
  // with each one's share of the readings taken. Only says what was measured,
  // never what mattered most: the model has no per-vital weight.
  const readingShare = useMemo(() => {
    const counts: Partial<Record<VitalMetric, number>> = {
      blood_pressure: bpStats.data?.readings_count.systolic_bp ?? 0,
      heart_rate: bpStats.data?.readings_count.heart_rate ?? 0,
      body_temp_f: tempStats.data?.readings_count.body_temp_f ?? 0,
      blood_glucose: glucoseStats.data?.readings_count.blood_glucose ?? 0,
      hemoglobin: hemoglobinStats.data?.readings_count.hemoglobin ?? 0,
    };
    const metrics = Object.keys(counts) as VitalMetric[];
    const values = metrics.map((m) => counts[m] ?? 0);
    const percentages = allocatePercentages(values);
    return metrics
      .map((m, i) => ({ metric: m, count: values[i], pct: percentages[i] }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [bpStats.data, tempStats.data, glucoseStats.data, hemoglobinStats.data]);

  // The category lines under the graph: every vital with readings in this
  // period on "All vitals", otherwise only the one picked.
  const categoryMetrics = allVitals
    ? CATEGORY_ORDER.filter((m) => readingShare.some((e) => e.metric === m))
    : CATEGORY_ORDER.includes(metric)
      ? [metric]
      : [];

  const cutoff = rangeCutoff(
    RANGE_OPTIONS.find((r) => r.value === range)!.days
  );

  const filteredReadings = useMemo(
    () =>
      (readingsQuery.data?.results ?? []).filter(
        (r) => new Date(r.recorded_at).getTime() >= cutoff
      ),
    [readingsQuery.data, cutoff]
  );

  const spec = VITAL_METRICS.find((m) => m.metric === metric)!;

  const isPending = readingsQuery.isPending;

  const assessmentByReading = useMemo(
    () => assessmentsByReading(riskQuery.data),
    [riskQuery.data]
  );
  const bounds = boundsQuery.data?.results ?? null;

  // What the graph draws: every vital, or the one picked.
  const chartMetric = allVitals ? "all" : metric;
  // The lines it could draw that have a reading in this range, each with a
  // tick box. A single vital other than blood pressure is one line, no box.
  const lines = seriesFor(chartMetric, true).filter((line) =>
    filteredReadings.some((r) => line.read(r) !== null)
  );
  const chartVisible = lines.length > 1 ? shown : undefined;
  const riskOf = (r: VitalReading) =>
    readingRisk(r, assessmentByReading.get(r.id), bounds, boundsQuery.isError);

  return (
    <>
      <div className={`mc-grid-2 ${s.charts}`} data-twocol>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Card>
            <CardHeader style={{ flexWrap: "wrap", gap: 12 }}>
              <div>
                <h2 className={s.title}>
                  {allVitals ? "All vitals" : spec.label}
                </h2>
                <p className={s.sub}>
                  {RANGE_OPTIONS.find((r) => r.value === range)?.label}
                </p>
              </div>
              <div className={`mc-actions ${s.toolbar}`}>
                <div style={{ width: 132, flex: "none" }}>
                  <Select
                    aria-label="Time range"
                    value={range}
                    onChange={(v) => setRange(v as Range)}
                    placeholder="Range"
                    options={RANGE_OPTIONS.map((r) => ({
                      value: r.value,
                      label: r.label,
                    }))}
                  />
                </div>
                <div style={{ width: 184, flex: "none" }}>
                  <Select
                    aria-label="Vital"
                    value={allVitals ? "all" : metric}
                    onChange={(v) => {
                      if (v === "all") {
                        setAllVitals(true);
                      } else {
                        setAllVitals(false);
                        setMetric(v as VitalMetric);
                      }
                    }}
                    placeholder="Vital"
                    options={[
                      { value: "all", label: "All vitals" },
                      ...VITAL_METRICS.map((m) => ({
                        value: m.metric,
                        label: m.label,
                      })),
                    ]}
                  />
                </div>
                <div className="mc-segmented">
                  <button
                    type="button"
                    className="mc-segment"
                    aria-pressed={view === "chart"}
                    onClick={() => setView("chart")}
                    aria-label="Chart view"
                  >
                    <LineChartIcon size={18} strokeWidth={2} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="mc-segment"
                    aria-pressed={view === "table"}
                    onClick={() => setView("table")}
                    aria-label="Table view"
                  >
                    <List size={18} strokeWidth={2} aria-hidden />
                  </button>
                </div>
                <button
                  type="button"
                  className="mc-iconbtn"
                  aria-label="Download CSV"
                  title="Download CSV"
                  disabled={filteredReadings.length === 0}
                  onClick={() =>
                    downloadCsv(
                      allVitals
                        ? toAllVitalsCsv(filteredReadings, (r) =>
                            riskText(riskOf(r))
                          )
                        : toCsv(filteredReadings, metric, (r) =>
                            riskText(riskOf(r))
                          ),
                      `${patientName.replace(/\s+/g, "_")}_${allVitals ? "all_vitals" : metric}_${range}.csv`
                    )
                  }
                >
                  <Download size={18} strokeWidth={2} aria-hidden />
                </button>
                <button
                  type="button"
                  className="mc-btn mc-btn-sm"
                  onClick={() => setShowAdd(true)}
                >
                  <Plus size={18} strokeWidth={2} aria-hidden />
                  Add Reading
                </button>
              </div>
            </CardHeader>

            {isPending ? (
              <CardBody>
                <LoadingLines label="Loading readings…" lines={4} />
              </CardBody>
            ) : readingsQuery.isError ? (
              // Never "No readings" when they simply could not be loaded: a
              // clinician would read that as a mother with nothing recorded.
              <CardBody>
                <EmptyState
                  title="Readings could not be loaded"
                  text="This is a problem reaching the server, not an empty record. Refresh to try again."
                />
              </CardBody>
            ) : filteredReadings.length === 0 ? (
              <CardBody>
                <EmptyState
                  title="No readings in this range"
                  text="Try a wider time range, or record one above."
                />
              </CardBody>
            ) : view === "chart" ? (
              <CardBody style={{ position: "relative" }}>
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-sm"
                  aria-label="Expand chart"
                  title="Expand chart"
                  onClick={() => setShowChartModal(true)}
                  style={{
                    position: "absolute",
                    // Above the plot, so it never covers a reference line's
                    // name at the top right ("160 severe").
                    top: -8,
                    right: 10,
                    zIndex: 1,
                  }}
                >
                  <Expand size={16} strokeWidth={2} aria-hidden />
                </button>
                <div className={s.main}>
                  <VitalsChart
                    readings={filteredReadings}
                    metric={chartMetric}
                    height={320}
                    showHeartRate={metric === "blood_pressure"}
                    visible={chartVisible}
                    legend={false}
                  />
                  {lines.length > 1 && !lines.some((l) => shown[l.key]) && (
                    <p className={s.scaleNote}>
                      Tick a vital below to draw it.
                    </p>
                  )}
                </div>
                {lines.length > 1 && (
                  <SeriesTicks
                    series={lines}
                    shown={shown}
                    onToggle={(key, on) =>
                      setShown((was) => ({ ...was, [key]: on }))
                    }
                  />
                )}
                {allVitals && lines.some((l) => !l.sharesScale) && (
                  <p className={s.scaleNote}>
                    Some vitals sit low on this scale — tick them to compare, or
                    pick one vital above to see it on its own scale.
                  </p>
                )}
              </CardBody>
            ) : (
              <div className="mc-dtable-wrap">
                <table className="mc-dtable">
                  <thead>
                    <tr>
                      <th>Reading Date</th>
                      {allVitals ? (
                        ALL_VITAL_COLUMNS.map((c) => (
                          <th key={c.key}>{c.title}</th>
                        ))
                      ) : spec.secondaryField ? (
                        <>
                          <th>Systolic</th>
                          <th>Diastolic</th>
                        </>
                      ) : (
                        <th>Value</th>
                      )}
                      <th>Source</th>
                      <th>Risk level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReadings.map((r) => {
                      const value = vitalValue(r, spec.field);
                      const secondary = spec.secondaryField
                        ? vitalValue(r, spec.secondaryField)
                        : null;
                      return (
                        <tr key={r.id} className="mc-dtable-row">
                          <td>{formatDateTime(r.recorded_at)}</td>
                          {allVitals ? (
                            ALL_VITAL_COLUMNS.map((c) => (
                              <td key={c.key}>{allVitalsCell(r, c.spec)}</td>
                            ))
                          ) : spec.secondaryField ? (
                            <>
                              <td>
                                {value !== null ? `${value} ${spec.unit}` : "—"}
                              </td>
                              <td>
                                {secondary !== null
                                  ? `${secondary} ${spec.unit}`
                                  : "—"}
                              </td>
                            </>
                          ) : (
                            <td>
                              {value !== null ? `${value} ${spec.unit}` : "—"}
                            </td>
                          )}
                          <td className="mc-dtable-sub">
                            {r.source_display}
                            <BandWindowNote reading={r} />
                          </td>
                          <td>
                            <RiskCell risk={riskOf(r)} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="mc-hint" style={{ padding: "12px 20px" }}>
                  Risk level is the AI model&apos;s assessment of that reading:
                  decision support, not a diagnosis. Marked
                  &ldquo;ranges&rdquo;, the model did not score it and the level
                  is its most serious vital against this patient&apos;s normal
                  ranges.
                  <br />
                  Readings are permanent records — an observation of a moment in
                  time isn&apos;t editable or deletable. A correction is a new
                  reading.
                </p>
              </div>
            )}
            {!isPending &&
              filteredReadings.length > 0 &&
              categoryMetrics.length > 0 && (
                <section className={c.section} aria-labelledby="by-category">
                  <div className={c.head}>
                    <h3 id="by-category" className={c.title}>
                      By category
                    </h3>
                    <span className={c.sub}>
                      Where her readings fell,{" "}
                      {RANGE_OPTIONS.find(
                        (r) => r.value === range
                      )?.label.toLowerCase()}
                    </span>
                  </div>
                  {categoryMetrics.map((m) => (
                    <AverageVitalSummary
                      key={m}
                      pregnancyId={pregnancyId}
                      metric={m}
                      period={period}
                    />
                  ))}
                </section>
              )}
          </Card>

          {riskQuery.data?.current && (
            <Card>
              <CardHeader>
                <div>
                  <div className="mc-card-title">AI Risk Assessment</div>
                  <div className="mc-card-sub">
                    The latest score on this pregnancy&apos;s record
                  </div>
                </div>
              </CardHeader>
              <CardBody>
                <ScoreResult assessment={riskQuery.data.current} compact />
              </CardBody>
            </Card>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <AISummaryPanel
            patientId={patientId}
            onViewReadings={() => setView("chart")}
          />

          <PatientQuickLogPanel
            patientId={patientId}
            patientLocationName={patientLocationName}
          />
        </div>
      </div>

      <Modal
        open={showChartModal}
        onClose={() => setShowChartModal(false)}
        title="Reading Chart"
      >
        {filteredReadings.length === 0 ? (
          <EmptyState
            title="No readings in this range"
            text="Try a wider time range, or record one above."
          />
        ) : (
          <div className={s.charts}>
            <VitalsChart
              readings={filteredReadings}
              metric={chartMetric}
              height={420}
              showHeartRate={metric === "blood_pressure"}
              visible={chartVisible}
            />
          </div>
        )}
      </Modal>

      <AddReadingModal
        pregnancyId={pregnancyId}
        patientName={patientName}
        dateOfBirth={patientQuery.data?.date_of_birth}
        open={showAdd}
        onClose={() => setShowAdd(false)}
      />
    </>
  );
}
