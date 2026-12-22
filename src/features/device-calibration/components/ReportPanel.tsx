"use client";

import { useState } from "react";

import { useDevices } from "@/features/monitoring/hooks/useMonitoring";
import {
  Measure,
  RESULT,
} from "@/features/platform-admin/devices/components/CalibrationReportCard";
import {
  Figure,
  Figures,
  Panel,
  PanelRow,
} from "@/features/reports/components/Panel";
import { Loader } from "@/shared/ui/Loader";
import { ShareRows } from "@/shared/ui/charts";

import { useReport } from "../hooks";
import type { ReportFilters } from "../types";
import { STANDARD_NOTE } from "../words";
import { SelectField } from "@/shared/ui/SelectField";
import { AgreementPlot } from "./AgreementPlot";
import s from "./calibration.module.css";

/** How this hospital's bands agree with the cuffs it measured, from its own checks only. */
export function ReportPanel() {
  const [filters, setFilters] = useState<ReportFilters>({
    device: "",
    firmware: "",
  });
  const devices = useDevices();
  const q = useReport(filters);

  const report = q.data;

  return (
    <>
      <PanelRow>
        <Panel
          title="Agreement with the cuff"
          note="From this hospital's own checks. Voided checks never count."
          controls={
            <>
              <div className={s.filter}>
                <label className="mc-label" htmlFor="cr-device">
                  Band
                </label>
                <SelectField
                  id="cr-device"
                  className="mc-input"
                  value={filters.device}
                  onChange={(e) =>
                    setFilters({ ...filters, device: e.target.value })
                  }
                >
                  <option value="">All bands</option>
                  {(devices.data ?? []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.serial_number}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className={s.filter}>
                <label className="mc-label" htmlFor="cr-firmware-text">
                  Firmware version
                </label>
                <input
                  maxLength={64}
                  id="cr-firmware-text"
                  className="mc-input"
                  placeholder="All versions"
                  value={filters.firmware}
                  onChange={(e) =>
                    setFilters({ ...filters, firmware: e.target.value })
                  }
                />
              </div>
            </>
          }
        >
          {q.isPending ? (
            <Loader kind="report" label="Working out the agreement" />
          ) : q.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {q.error instanceof Error
                ? q.error.message
                : "The report could not be loaded."}
            </p>
          ) : (
            <>
              <p className={s.verdict}>
                <span className={RESULT[q.data.screening_result].badge}>
                  {RESULT[q.data.screening_result].label}
                </span>
              </p>
              <AgreementPlot
                unit="mmHg"
                rows={[
                  { label: "Systolic", stats: q.data.systolic },
                  { label: "Diastolic", stats: q.data.diastolic },
                ]}
              />
              <AgreementPlot
                unit="beats a minute"
                rows={[{ label: "Pulse", stats: q.data.heart_rate }]}
              />
            </>
          )}
        </Panel>
        <Panel title="What it is based on">
          {report ? (
            <>
              <Figures>
                <Figure label="Checks" value={report.counts.checks} />
                <Figure
                  label="Women"
                  value={report.counts.bp_subjects}
                  note="With a pressure pair"
                />
              </Figures>
              <ShareRows
                label="Checks by whether the band had readings"
                slices={[
                  {
                    key: "matched",
                    label: "Matched to the band",
                    value: report.counts.matched,
                    tone: "main",
                  },
                  {
                    key: "unmatched",
                    label: "Not yet matched",
                    value: report.counts.unmatched,
                    tone: "none",
                  },
                ]}
              />
              <p className={s.statement}>{report.standard.statement}</p>
              <p className={s.small}>
                {report.standard.name}. Differences are band minus cuff.{" "}
                {report.counts.checks} checks ({report.counts.matched} matched,{" "}
                {report.counts.unmatched} not yet matched,{" "}
                {report.counts.voided} voided). {report.counts.bp_pairs} blood
                pressure pairs from {report.counts.bp_subjects} women;{" "}
                {report.counts.heart_rate_pairs} pulse pairs.
                {report.bp_gap_seconds.median !== null &&
                  ` Time between band and cuff: median ${report.bp_gap_seconds.median} s, longest ${report.bp_gap_seconds.max} s.`}
              </p>
              <p className={s.small}>{STANDARD_NOTE}</p>
            </>
          ) : (
            <p className={s.small}>
              {q.isError ? "Nothing could be read." : "Reading the checks…"}
            </p>
          )}
        </Panel>
      </PanelRow>
      {report && (
        <div className={s.measures}>
          <Measure title="Systolic" unit="mmHg" s={report.systolic} />
          <Measure title="Diastolic" unit="mmHg" s={report.diastolic} />
          <Measure title="Pulse" unit="bpm" s={report.heart_rate} />
        </div>
      )}
    </>
  );
}
