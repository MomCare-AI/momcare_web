"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Download, FileHeart } from "lucide-react";

import { usePatientMonitoring } from "@/features/monitoring-notes/hooks/useMonitoringNotes";
import { useReadings } from "@/features/monitoring/hooks/useMonitoring";
import type { VitalReading } from "@/features/monitoring/types";
import { downloadCsv } from "@/shared/lib/exportCsv";
import { AxisBars } from "@/shared/ui/charts";
import { contactBars, readingBars } from "../recordCounts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { Select } from "@/shared/ui/Select";
import { Switch } from "@/shared/ui/Switch";
import s from "./documents.module.css";

type Range = "2d" | "1w" | "1m" | "3m" | "6m";

/** A plain helper, not called directly in a component/memo body — same
 *  established pattern PatientReadingsPanel.tsx uses for this impure read. */
function rangeCutoff(days: number): number {
  return Date.now() - days * 24 * 60 * 60 * 1000;
}

const RANGE_OPTIONS: { value: Range; label: string; days: number }[] = [
  { value: "2d", label: "2 Days", days: 2 },
  { value: "1w", label: "1 Week", days: 7 },
  { value: "1m", label: "1 Month", days: 30 },
  { value: "3m", label: "3 Months", days: 90 },
  { value: "6m", label: "6 Months", days: 180 },
];

const MONTH_OPTIONS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
].map((label, i) => ({ value: String(i + 1), label }));

function yearOptions(): { value: string; label: string }[] {
  const current = new Date().getFullYear();
  return Array.from({ length: 5 }, (_, i) => {
    const y = current - i;
    return { value: String(y), label: String(y) };
  });
}

function toReadingsCsv(readings: VitalReading[]): string {
  const header =
    "Recorded at,Systolic BP,Diastolic BP,Heart rate,Temperature (F),Blood glucose,Hemoglobin,Source\n";
  const rows = readings
    .map((r) =>
      [
        r.recorded_at,
        r.systolic_bp ?? "",
        r.diastolic_bp ?? "",
        r.heart_rate ?? "",
        r.body_temp_f ?? "",
        r.blood_glucose ?? "",
        r.hemoglobin ?? "",
        r.source_display,
      ].join(",")
    )
    .join("\n");
  return header + rows;
}

interface Props {
  patientId: string;
  pregnancyId: string | null;
  patientName: string;
}

/**
 * "Medical Report" (every reading in a date range) and "Audit Report"
 * (a month's contact-log summary), matching the reference platform's own
 * Documents screen. Both are genuinely real now — `useReadings` and
 * `usePatientMonitoring` already fetch everything needed, and the CSV
 * itself is just a client-side Blob download of data already in the
 * browser, the same honest pattern the Readings tab's own CSV export uses.
 * "Share" is dropped, not stubbed — no messaging/sharing infrastructure
 * exists anywhere in MomCare (same reasoning as the Readings tab).
 */
export function PatientDocumentsPanel({
  patientId,
  pregnancyId,
  patientName,
}: Props) {
  const [range, setRange] = useState<Range>("1m");
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));

  const readingsQuery = useReadings(pregnancyId ?? undefined);
  const monitoringQuery = usePatientMonitoring(
    patientId,
    Number(year),
    Number(month)
  );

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

  const monthLabel = MONTH_OPTIONS.find((m) => m.value === month)!.label;
  const totalFormatted = monitoringQuery.data?.totals.total_formatted;
  const entries = monitoringQuery.data?.results ?? [];

  const downloadAuditReport = () => {
    const header = "Recorded at,Type,Author,Duration/Note\n";
    const rows = entries
      .map((e) => {
        if (e.session) {
          return [
            e.recorded_at,
            "Session",
            e.session.added_by_name,
            `${Math.round(e.session.duration_seconds / 60)} min`,
          ]
            .map((v) => `"${String(v).replace(/"/g, '""')}"`)
            .join(",");
        }
        if (e.note) {
          return [e.recorded_at, "Note", e.note.added_by_name, e.note.note]
            .map((v) => `"${String(v).replace(/"/g, '""')}"`)
            .join(",");
        }
        return "";
      })
      .filter(Boolean)
      .join("\n");
    const summary = `\n\nTotal time this month,${totalFormatted ?? "0m 0s"}\n`;
    downloadCsv(
      `${patientName.replace(/\s+/g, "_")}_audit_${monthLabel}_${year}.csv`,
      header + rows + summary
    );
  };

  const days = RANGE_OPTIONS.find((r) => r.value === range)!.days;
  const sessions = entries.filter((e) => e.session).length;

  return (
    <div className={s.reports}>
      <section className={s.report} aria-label="Medical report">
        <header className={s.head}>
          <span className={s.icon} aria-hidden>
            <FileHeart size={22} strokeWidth={1.8} />
          </span>
          <div>
            <h2>Medical report</h2>
            <p>Every reading in the range you pick, as a spreadsheet.</p>
          </div>
        </header>

        <div className={s.tools}>
          <Switch
            label="Date range"
            options={RANGE_OPTIONS.map((r) => ({
              value: r.value,
              label: r.label,
            }))}
            value={range}
            onChange={setRange}
          />
        </div>

        {!pregnancyId ? (
          <EmptyState
            title="No active pregnancy"
            text="Readings need one to attach to, so there is nothing to report."
          />
        ) : readingsQuery.isPending ? (
          <Loader kind="report" label="Gathering her readings" />
        ) : readingsQuery.isError ? (
          <EmptyState
            title="Readings could not be loaded"
            text="This is a problem reaching the server, not an empty record. Refresh to try again."
          />
        ) : (
          <>
            <dl className={s.figures}>
              <div data-main>
                <dt>Readings in this range</dt>
                <dd className="mc-kpi-number">{filteredReadings.length}</dd>
              </div>
              <div>
                <dt>Days with a reading</dt>
                <dd className="mc-kpi-number">
                  {
                    new Set(
                      filteredReadings.map((r) =>
                        new Date(r.recorded_at).toDateString()
                      )
                    ).size
                  }
                </dd>
              </div>
            </dl>
            {filteredReadings.length > 0 ? (
              <AxisBars
                label={`Readings per ${days > 31 ? "week" : "day"}`}
                bars={readingBars(filteredReadings, days, rangeCutoff(0))}
                series={[{ key: "readings", label: "Readings", tone: "main" }]}
                yLabel="Readings"
                xLabel={days > 31 ? "Week starting" : "Day"}
                legend={false}
                height={200}
              />
            ) : (
              <p className={s.none}>No readings in this range.</p>
            )}
          </>
        )}

        <button
          type="button"
          className={`mc-btn ${s.download}`}
          disabled={!pregnancyId || filteredReadings.length === 0}
          onClick={() =>
            downloadCsv(
              `${patientName.replace(/\s+/g, "_")}_readings_${range}.csv`,
              toReadingsCsv(filteredReadings)
            )
          }
        >
          <Download size={16} strokeWidth={2} aria-hidden />
          Download
        </button>
      </section>

      <section className={s.report} aria-label="Audit report">
        <header className={s.head}>
          <span className={s.icon} aria-hidden>
            <ClipboardList size={22} strokeWidth={1.8} />
          </span>
          <div>
            <h2>Audit report</h2>
            <p>A month of calls, notes and time spent on her care.</p>
          </div>
        </header>

        <div className={s.tools}>
          <div className={s.pick}>
            <Select
              aria-label="Month"
              value={month}
              onChange={setMonth}
              placeholder="Month"
              options={MONTH_OPTIONS}
            />
          </div>
          <div className={s.pick} data-narrow>
            <Select
              aria-label="Year"
              value={year}
              onChange={setYear}
              placeholder="Year"
              options={yearOptions()}
            />
          </div>
        </div>

        {monitoringQuery.isPending ? (
          <Loader kind="report" label="Counting the month" />
        ) : monitoringQuery.isError ? (
          <EmptyState
            title="The month could not be loaded"
            text="This is a problem reaching the server, not an empty month. Refresh to try again."
          />
        ) : (
          <>
            <dl className={s.figures}>
              <div data-main>
                <dt>Entries logged</dt>
                <dd className="mc-kpi-number">{entries.length}</dd>
              </div>
              <div>
                <dt>Time this month</dt>
                <dd>{totalFormatted ?? "0m 0s"}</dd>
              </div>
            </dl>
            {entries.length > 0 ? (
              <AxisBars
                label={`Entries in ${monthLabel} ${year}, by week`}
                bars={contactBars(entries, Number(year), Number(month))}
                series={[
                  { key: "session", label: "With time logged", tone: "main" },
                  { key: "note", label: "Note only", tone: "lime" },
                ]}
                yLabel="Entries"
                xLabel={`Days of ${monthLabel}`}
                height={200}
              />
            ) : (
              <p className={s.none}>
                Nothing logged in {monthLabel} {year}.
              </p>
            )}
            {entries.length > 0 && (
              <p className={s.note}>
                {sessions} with time logged, {entries.length - sessions} note
                {entries.length - sessions === 1 ? "" : "s"} only
              </p>
            )}
          </>
        )}

        <button
          type="button"
          className={`mc-btn ${s.download}`}
          disabled={entries.length === 0}
          onClick={downloadAuditReport}
        >
          <Download size={16} strokeWidth={2} aria-hidden />
          Download
        </button>
      </section>
    </div>
  );
}
