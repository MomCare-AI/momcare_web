"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import type { Device } from "@/features/monitoring/types";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";

import { useDeviceCoverage } from "../hooks";
import {
  MONTH_CHOICES,
  coverageLine,
  coveragePercent,
  monthLabel,
} from "../words";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./bands.module.css";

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

      {q.isPending && <Loader kind="band" label="Counting the days" />}
      {q.isError && (
        <p className="mc-alert mc-alert-error" role="alert">
          {refusalMessages(q.error, "Could not load the coverage.").join(" ")}
        </p>
      )}
      {q.data && (
        <>
          <ul className={s.months} aria-label="Coverage by month">
            {q.data.months.map((row) => (
              <li key={row.month} className={s.month}>
                <b>{monthLabel(row.month)}</b>
                <span>{coverageLine(row)}</span>
                <span
                  role="img"
                  aria-label={`${coveragePercent(row)}% of the days`}
                  className={s.monthBar}
                >
                  <i style={{ width: `${coveragePercent(row)}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="mc-hint" style={{ marginTop: 16 }}>
            A day counts when the band sent at least one measured window. Days
            are counted on the clock of {q.data.timezone}.
          </p>
        </>
      )}
    </Modal>
  );
}
