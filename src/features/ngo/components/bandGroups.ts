import type { AxisBar, AxisSeries } from "@/shared/ui/charts";
import type { BandStatus, NgoBand } from "../types";
import { BAND_NEEDS_LOOK, BAND_ORDER, BAND_STATUS } from "./bandStatus";
import { ago } from "./when";

/** The three ways the bands page counts its bands. */
export type BandView = "status" | "battery" | "batch";

/** One bar of a view, chosen to show only its bands in the list. */
export interface BandPick {
  view: BandView;
  key: string;
}

const LEVELS = [
  { key: "80", label: "80 to 100%", from: 80 },
  { key: "60", label: "60 to 79%", from: 60 },
  { key: "40", label: "40 to 59%", from: 40 },
  { key: "20", label: "20 to 39%", from: 20 },
  { key: "0", label: "Under 20%", from: 0 },
];

/** The battery bar a band belongs to; null when it never sent its level. */
export const levelOf = (percent: number | null): string | null =>
  percent === null
    ? null
    : (LEVELS.find((l) => percent >= l.from)?.key ?? null);

const isOut = (s: BandStatus) =>
  s === "deployed" || BAND_NEEDS_LOOK.includes(s);

function batchPart(s: BandStatus): "free" | "out" | "other" {
  if (s === "in_stock") return "free";
  return isOut(s) ? "out" : "other";
}

const SERIES: Record<BandView, AxisSeries[]> = {
  status: BAND_ORDER.map((s) => ({
    key: s,
    label: "Bands",
    tone: BAND_STATUS[s].chart,
  })),
  battery: [
    { key: "ok", label: "Bands", tone: "main" },
    { key: "mid", label: "Bands", tone: "green" },
    // Under 20% is the level at which the band is called "low battery".
    { key: "low", label: "Bands", tone: "medium" },
  ],
  batch: [
    { key: "out", label: "Lent out", tone: "main" },
    { key: "free", label: "In stock", tone: "lime" },
    { key: "other", label: "Returned or retired", tone: "none" },
  ],
};

export function bandChart(
  bands: NgoBand[],
  view: BandView
): { bars: AxisBar[]; series: AxisSeries[] } {
  const series = SERIES[view];
  if (view === "status")
    return {
      series,
      bars: BAND_ORDER.map((s) => ({
        key: s,
        label: BAND_STATUS[s].label,
        parts: [{ key: s, value: bands.filter((b) => b.status === s).length }],
      })),
    };
  if (view === "battery")
    return {
      series,
      bars: LEVELS.map((l) => ({
        key: l.key,
        label: l.label,
        parts: [
          {
            key: l.from === 0 ? "low" : l.from >= 60 ? "ok" : "mid",
            value: bands.filter((b) => levelOf(b.batteryPercent) === l.key)
              .length,
          },
        ],
      })),
    };
  const batches = [...new Set(bands.map((b) => b.batch))].sort();
  return {
    series,
    bars: batches.map((batch) => {
      const own = bands.filter((b) => b.batch === batch);
      return {
        key: batch,
        label: batch,
        title: `Batch ${batch}`,
        parts: series.map(({ key }) => ({
          key,
          value: own.filter((b) => batchPart(b.status) === key).length,
        })),
      };
    }),
  };
}

export function isPicked(b: NgoBand, pick: BandPick | null): boolean {
  if (!pick) return true;
  if (pick.view === "status") return b.status === pick.key;
  if (pick.view === "batch") return b.batch === pick.key;
  return levelOf(b.batteryPercent) === pick.key;
}

export function pickWords(pick: BandPick): string {
  if (pick.view === "status")
    return BAND_STATUS[pick.key as BandStatus]?.label ?? pick.key;
  if (pick.view === "batch") return `Batch ${pick.key}`;
  return `Battery ${LEVELS.find((l) => l.key === pick.key)?.label.toLowerCase() ?? pick.key}`;
}

/** Why a band needs someone, in its own words; null when it is fine. */
export function bandTrouble(b: NgoBand, now?: number): string | null {
  if (b.status === "offline")
    return b.lastSyncAt
      ? `Last heard from ${ago(b.lastSyncAt, now)}`
      : "Has never synced";
  if (b.status === "low_battery")
    return b.batteryPercent === null
      ? "Battery low"
      : `Battery at ${b.batteryPercent}%`;
  if (b.status === "recall_pending") return "Not back yet";
  return null;
}
