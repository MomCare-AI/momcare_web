"use client";

import { Watch } from "lucide-react";
import { useState } from "react";

import type { Device } from "@/features/monitoring/types";
import {
  Figure,
  Figures,
  NoFigures,
  Panel,
  PanelRow,
} from "@/features/reports/components/Panel";
import { AxisBars, ShareRows } from "@/shared/ui/charts";
import { Switch } from "@/shared/ui/Switch";

import {
  bandBars,
  statusSlices,
  wornFigures,
  type BandMeasure,
} from "../bandCharts";

export type BandPick = { by: "status" | "bucket"; key: string } | null;

const MEASURES: { value: BandMeasure; label: string; axis: string }[] = [
  { value: "battery", label: "Battery", axis: "Last reported battery" },
  { value: "data", label: "Last data", axis: "Time since the last data" },
  { value: "connection", label: "Connection", axis: "Connection" },
];

/** How the bands on patients are doing, and where the rest are. Picking a bar or a row narrows the list below. */
export function BandsOverview({
  devices,
  pick,
  onPick,
}: {
  devices: Device[];
  pick: BandPick;
  onPick: (pick: BandPick) => void;
}) {
  const [measure, setMeasure] = useState<BandMeasure>("battery");
  const worn = devices.filter((d) => d.status === "assigned");
  const figures = wornFigures(worn);
  const { bars, series } = bandBars(worn, measure);
  const toggle = (by: "status" | "bucket") => (key: string) =>
    onPick(pick?.by === by && pick.key === key ? null : { by, key });

  return (
    <PanelRow>
      <Panel
        title="Bands on patients"
        controls={
          <Switch
            label="Show bands by"
            value={measure}
            options={MEASURES}
            onChange={(m) => {
              setMeasure(m);
              if (pick?.by === "bucket") onPick(null);
            }}
          />
        }
      >
        <Figures>
          <Figure label="On a patient" value={worn.length} />
          <Figure
            label="Sending data"
            value={figures.sending}
            note="In the last 12 hours"
          />
          <Figure
            label="Low battery"
            value={figures.lowBattery}
            note="Under 20%"
          />
          <Figure
            label="No battery report"
            value={figures.noReport}
            note="Not counted as empty"
          />
        </Figures>
        {worn.length === 0 ? (
          <NoFigures icon={<Watch size={22} strokeWidth={1.9} />}>
            No band is on a patient now. Give one out from the patient&apos;s
            own page.
          </NoFigures>
        ) : (
          <AxisBars
            label="Bands on patients"
            yLabel="Bands"
            xLabel={MEASURES.find((m) => m.value === measure)?.axis}
            bars={bars}
            series={series}
            height={230}
            picked={pick?.by === "bucket" ? pick.key : null}
            onPick={toggle("bucket")}
          />
        )}
      </Panel>
      <Panel title="Where every band is">
        <Figures>
          <Figure label="Bands in all" value={devices.length} />
          <Figure
            label="Need attention"
            value={
              devices.filter(
                (d) => d.status !== "assigned" && d.status !== "in_stock"
              ).length
            }
            note="Returned, faulty or lost"
          />
        </Figures>
        <ShareRows
          label="Bands by status"
          slices={statusSlices(devices)}
          picked={pick?.by === "status" ? pick.key : null}
          onPick={toggle("status")}
        />
      </Panel>
    </PanelRow>
  );
}
