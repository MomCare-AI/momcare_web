"use client";

import { useState } from "react";

import type { PatientListItem } from "@/features/patients/types";
import { Switch } from "@/shared/ui/Switch";

import {
  ENROLMENT_SERIES,
  enrolmentBars,
  overTime,
  type EnrolmentSplit,
} from "../lib/trends";
import { CountRows } from "./CountRows";
import { Figure, Figures, NoFigures, Panel } from "./Panel";

const RANGES = [
  { value: "3", label: "3 months" },
  { value: "6", label: "6 months" },
  { value: "12", label: "12 months" },
];
const SPLITS: { value: EnrolmentSplit; label: string }[] = [
  { value: "risk", label: "By risk" },
  { value: "status", label: "By status" },
];

/**
 * Patients enrolled each month over a chosen time, one row a month, newest
 * first: a bar with the count, the busiest month in lime, and the split (by
 * latest risk, or active and inactive) in words with a dot each, so a risk
 * colour never appears without its word. A month with nobody says "None".
 * Choosing a month lists its patients beside the card.
 */
export function EnrollmentTrendChart({
  patients,
  picked,
  onPick,
}: {
  patients: PatientListItem[];
  /** The month chosen on the chart ("2026-12"). */
  picked: string | null;
  onPick: (month: string | null) => void;
}) {
  const [range, setRange] = useState("6");
  const [split, setSplit] = useState<EnrolmentSplit>("risk");
  const bars = enrolmentBars(patients, Number(range), split);
  const { total, average, busiest } = overTime(bars);

  return (
    <Panel
      title="Patients enrolled"
      controls={
        <>
          <Switch
            label="Split the bars"
            value={split}
            options={SPLITS}
            onChange={setSplit}
          />
          <Switch
            label="Time range"
            value={range}
            options={RANGES}
            onChange={(next) => {
              setRange(next);
              onPick(null);
            }}
          />
        </>
      }
    >
      {patients.length === 0 ? (
        <NoFigures>No patients enrolled yet.</NoFigures>
      ) : (
        <>
          <Figures>
            <Figure label={`Last ${range} months`} value={total} />
            <Figure label="A month, on average" value={average} />
            <Figure
              accent
              label="Busiest month"
              value={busiest?.label ?? "—"}
              note={busiest ? undefined : "Nobody enrolled"}
            />
          </Figures>
          <CountRows
            key={range}
            label={`Patients enrolled each month, last ${range} months, ${split === "risk" ? "by latest risk" : "by status"}`}
            rows={[...bars].reverse()}
            series={ENROLMENT_SERIES[split]}
            highlight={busiest?.key ?? null}
            picked={picked}
            onPick={(month) => onPick(month === picked ? null : month)}
          />
        </>
      )}
    </Panel>
  );
}
