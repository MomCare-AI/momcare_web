"use client";

import { useState } from "react";

import { useDevices } from "@/features/monitoring/hooks/useMonitoring";
import {
  Measure,
  RESULT,
} from "@/features/platform-admin/devices/components/CalibrationReportCard";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useReport } from "../hooks";
import type { ReportFilters } from "../types";
import { STANDARD_NOTE } from "../words";

/** How this hospital's bands agree with the cuffs it measured, from its own checks only. */
export function ReportPanel() {
  const [filters, setFilters] = useState<ReportFilters>({
    device: "",
    firmware: "",
  });
  const devices = useDevices();
  const q = useReport(filters);

  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Agreement with the cuff</h2>
          <p className="mc-card-sub">
            From this hospital&apos;s own checks. Voided checks never count.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 14,
            marginBottom: 14,
          }}
        >
          <div>
            <label className="mc-label" htmlFor="cr-device">
              Band
            </label>
            <select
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
            </select>
          </div>
          <div>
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
        </div>
        {q.isPending ? (
          <RowSkeleton count={3} />
        ) : q.isError ? (
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "The report could not be loaded."}
          </p>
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
              <span className={RESULT[q.data.screening_result].badge}>
                {RESULT[q.data.screening_result].label}
              </span>
            </div>
            <p style={{ margin: "10px 0", fontSize: 13.5, lineHeight: 1.5 }}>
              {q.data.standard.statement}
            </p>
            <p className="mc-hint" style={{ marginTop: 0 }}>
              {q.data.standard.name}. Differences are band minus cuff.{" "}
              {q.data.counts.checks} checks ({q.data.counts.matched} matched,{" "}
              {q.data.counts.unmatched} not yet matched, {q.data.counts.voided}{" "}
              voided). {q.data.counts.bp_pairs} blood pressure pairs from{" "}
              {q.data.counts.bp_subjects} women;{" "}
              {q.data.counts.heart_rate_pairs} pulse pairs.
              {q.data.bp_gap_seconds.median !== null &&
                ` Time between band and cuff: median ${q.data.bp_gap_seconds.median} s, longest ${q.data.bp_gap_seconds.max} s.`}
            </p>
            <p className="mc-hint">{STANDARD_NOTE}</p>
            <div className="mc-grid-even" style={{ marginBottom: 0 }}>
              <Measure title="Systolic" unit="mmHg" s={q.data.systolic} />
              <Measure title="Diastolic" unit="mmHg" s={q.data.diastolic} />
              <Measure title="Pulse" unit="bpm" s={q.data.heart_rate} />
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}
