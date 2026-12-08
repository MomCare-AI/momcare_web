"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import type { Device } from "@/features/monitoring/types";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useDeviceCoverage } from "../hooks";
import {
  MONTH_CHOICES,
  coverageLine,
  coveragePercent,
  monthLabel,
} from "../words";

/** Which days a band delivered data, month by month: a quick way to see a band that has gone quiet. */
export function CoverageModal({
  device,
  onClose,
}: {
  device: Device;
  onClose: () => void;
}) {
  const [months, setMonths] = useState<number>(6);
  const q = useDeviceCoverage(device.id, months);

  return (
    <Modal
      open
      onClose={onClose}
      title="Days with data"
      subtitle={device.serial_number}
    >
      <label className="mc-label" htmlFor="coverage-months">
        Show
      </label>
      <select
        id="coverage-months"
        className="mc-input"
        value={months}
        onChange={(e) => setMonths(Number(e.target.value))}
      >
        {MONTH_CHOICES.map((m) => (
          <option key={m} value={m}>
            the last {m} months
          </option>
        ))}
      </select>

      {q.isPending && <RowSkeleton count={3} />}
      {q.isError && (
        <p className="mc-alert mc-alert-error" role="alert">
          {refusalMessages(q.error, "Could not load the coverage.").join(" ")}
        </p>
      )}
      {q.data && (
        <>
          <div
            className="mc-rows"
            aria-label="Coverage by month"
            style={{ marginTop: 12 }}
          >
            {q.data.months.map((row) => (
              <div key={row.month} className="mc-row">
                <div className="mc-main">
                  <div className="mc-title">{monthLabel(row.month)}</div>
                  <div className="mc-meta">{coverageLine(row)}</div>
                  <div
                    role="img"
                    aria-label={`${coveragePercent(row)}% of the days`}
                    style={{
                      height: 6,
                      borderRadius: 3,
                      background: "#e2e8f0",
                      marginTop: 6,
                    }}
                  >
                    <div
                      style={{
                        width: `${coveragePercent(row)}%`,
                        height: "100%",
                        borderRadius: 3,
                        background: "#2563eb",
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="mc-hint" style={{ marginTop: 10 }}>
            A day counts when the band sent at least one measured window. Days
            are counted on the clock of {q.data.timezone}.
          </p>
        </>
      )}
    </Modal>
  );
}
