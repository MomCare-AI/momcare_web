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
import { SelectField } from "@/shared/ui/SelectField";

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
      <SelectField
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
      </SelectField>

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
                  <div className="mc-meta tabular-nums">
                    {coverageLine(row)}
                  </div>
                  <div
                    role="img"
                    aria-label={`${coveragePercent(row)}% of the days`}
                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--c-surface-subtle)]"
                  >
                    <div
                      className="h-full rounded-full bg-[var(--c-teal)] transition-[width] duration-200 ease-out"
                      style={{ width: `${coveragePercent(row)}%` }}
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
