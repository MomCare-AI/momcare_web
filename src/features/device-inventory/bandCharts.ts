import { bandHealth } from "@/features/monitoring/bandStatus";
import type { Device } from "@/features/monitoring/types";
import type { AxisBar, AxisSeries, Slice } from "@/shared/ui/charts";

/** Under this the server itself calls a band's battery low (bands/services.py). */
export const LOW_BATTERY = 20;

export type StockGroup = "assigned" | "in_stock" | "attention";

export function groupOf(device: Pick<Device, "status">): StockGroup {
  if (device.status === "assigned") return "assigned";
  if (device.status === "in_stock") return "in_stock";
  return "attention"; // faulty, lost, returned: all need a human decision
}

const STATUSES: {
  key: Device["status"];
  label: string;
  tone: Slice["tone"];
}[] = [
  // Three colours for three groups: blue in use, soft blue ready to give
  // out, ink for the bands that need attention (returned, faulty or lost).
  { key: "assigned", label: "On a patient", tone: "main" },
  { key: "in_stock", label: "In stock", tone: "soft" },
  { key: "returned", label: "Returned", tone: "ink" },
  { key: "faulty", label: "Faulty", tone: "ink" },
  { key: "lost", label: "Lost", tone: "ink" },
];

/** Every band by what it is now, in a fixed order. */
export function statusSlices(devices: Pick<Device, "status">[]): Slice[] {
  return STATUSES.map((x) => ({
    ...x,
    value: devices.filter((d) => d.status === x.key).length,
  }));
}

export type BandMeasure = "battery" | "data" | "connection";

type Reported = Pick<
  Device,
  "battery_pct" | "last_data_at" | "connection_status"
>;

interface Bucket {
  key: string;
  label: string;
  title: string;
  series: string;
  holds: (device: Reported) => boolean;
}

const battery = (d: Reported) =>
  typeof d.battery_pct === "number" ? d.battery_pct : null;
const between = (from: number, to: number) => (d: Reported) => {
  const b = battery(d);
  return b !== null && b >= from && b < to;
};
const hoursAgo = (d: Reported, now: number) =>
  d.last_data_at
    ? (now - new Date(d.last_data_at).getTime()) / 3_600_000
    : null;

const bucket = (
  key: string,
  label: string,
  title: string,
  series: string,
  holds: Bucket["holds"]
): Bucket => ({ key, label, title, series, holds });

function buckets(measure: BandMeasure, now: number): Bucket[] {
  const since = (from: number, to: number) => (d: Reported) => {
    const h = hoursAgo(d, now);
    return h !== null && h >= from && h < to;
  };
  if (measure === "battery")
    return [
      bucket(
        "b0",
        `Under ${LOW_BATTERY}%`,
        `Battery under ${LOW_BATTERY}%`,
        "low",
        between(0, LOW_BATTERY)
      ),
      bucket("b1", "20–39%", "Battery 20 to 39%", "ok", between(20, 40)),
      bucket("b2", "40–59%", "Battery 40 to 59%", "ok", between(40, 60)),
      bucket("b3", "60–79%", "Battery 60 to 79%", "ok", between(60, 80)),
      bucket("b4", "80–100%", "Battery 80 to 100%", "ok", between(80, 101)),
      bucket(
        "b5",
        "No report",
        "No battery report",
        "none",
        (d) => battery(d) === null
      ),
    ];
  if (measure === "data")
    return [
      // Twelve hours is where the portal already calls a reading stale.
      bucket(
        "d0",
        "Under 12 h",
        "Data in the last 12 hours",
        "ok",
        since(-Infinity, 12)
      ),
      bucket(
        "d1",
        "12–24 h",
        "Last data 12 to 24 hours ago",
        "quiet",
        since(12, 24)
      ),
      bucket(
        "d2",
        "1–3 days",
        "Last data 1 to 3 days ago",
        "quiet",
        since(24, 96)
      ),
      bucket(
        "d3",
        "4–7 days",
        "Last data 4 to 7 days ago",
        "quiet",
        since(96, 192)
      ),
      bucket(
        "d4",
        "Over 7 days",
        "Last data over 7 days ago",
        "quiet",
        since(192, Infinity)
      ),
      bucket("d5", "Never", "No data yet", "none", (d) => !d.last_data_at),
    ];
  return [
    bucket(
      "c0",
      "Connected",
      "Connected",
      "ok",
      (d) => d.connection_status === "connected"
    ),
    bucket(
      "c1",
      "Disconnected",
      "Disconnected",
      "off",
      (d) => d.connection_status === "disconnected"
    ),
    bucket(
      "c2",
      "Unknown",
      "Connection unknown",
      "none",
      (d) =>
        d.connection_status !== "connected" &&
        d.connection_status !== "disconnected"
    ),
  ];
}

const SERIES: Record<BandMeasure, AxisSeries[]> = {
  battery: [
    { key: "low", label: "Low battery", tone: "ink" },
    { key: "ok", label: "Battery reported", tone: "main" },
    { key: "none", label: "No report", tone: "none" },
  ],
  data: [
    { key: "ok", label: "Sending data", tone: "main" },
    { key: "quiet", label: "Gone quiet", tone: "ink" },
    { key: "none", label: "No data yet", tone: "none" },
  ],
  connection: [
    { key: "ok", label: "Connected", tone: "main" },
    { key: "off", label: "Disconnected", tone: "ink" },
    { key: "none", label: "Unknown", tone: "none" },
  ],
};

/** The worn bands counted by battery, by how fresh their data is, or by connection. */
export function bandBars(
  worn: Reported[],
  measure: BandMeasure,
  now: number = Date.now()
): { bars: AxisBar[]; series: AxisSeries[] } {
  return {
    series: SERIES[measure],
    bars: buckets(measure, now).map((b) => ({
      key: b.key,
      label: b.label,
      title: b.title,
      parts: [{ key: b.series, value: worn.filter(b.holds).length }],
    })),
  };
}

/** The words of a bar, and which bands it counted. */
export function bandBucket(key: string, now: number = Date.now()) {
  const all = (["battery", "data", "connection"] as const).flatMap((m) =>
    buckets(m, now)
  );
  return all.find((b) => b.key === key) ?? null;
}

/** The three numbers above the chart, all about bands on a patient. */
export function wornFigures(worn: Device[]) {
  return {
    sending: worn.filter((d) => d.last_data_at && !bandHealth(d).lastData.stale)
      .length,
    lowBattery: worn.filter(between(0, LOW_BATTERY)).length,
    noReport: worn.filter((d) => battery(d) === null).length,
  };
}
