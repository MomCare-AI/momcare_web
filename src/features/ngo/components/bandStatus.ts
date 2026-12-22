import {
  BatteryLow,
  Check,
  CircleSlash,
  PackageCheck,
  Undo2,
  Watch,
  WifiOff,
  type LucideIcon,
} from "lucide-react";

import type { ChartTone } from "@/shared/ui/charts";
import type { BandStatus } from "../types";
import type { DotTone } from "./blocks";
import type { PillTone } from "./ui";

interface BandState {
  label: string;
  /** Her status pill. */
  pill: PillTone;
  Icon: LucideIcon;
  dot: DotTone | undefined;
  /** Its bar in a chart. */
  chart: ChartTone;
}

/** The word, colour and icon of each band status, the same on every page. */
export const BAND_STATUS: Record<BandStatus, BandState> = {
  in_stock: {
    label: "In stock",
    pill: "slate",
    Icon: PackageCheck,
    dot: "lime",
    chart: "lime",
  },
  deployed: {
    label: "Deployed",
    pill: "green",
    Icon: Check,
    dot: "main",
    chart: "main",
  },
  offline: {
    label: "Offline",
    pill: "amber",
    Icon: WifiOff,
    dot: "medium",
    chart: "medium",
  },
  low_battery: {
    label: "Low battery",
    pill: "amber",
    Icon: BatteryLow,
    dot: "medium",
    chart: "medium",
  },
  recall_pending: {
    label: "Recall requested",
    pill: "amber",
    Icon: Undo2,
    dot: "ink",
    chart: "ink",
  },
  returned: {
    label: "Returned",
    pill: "teal",
    Icon: Watch,
    dot: "green",
    chart: "green",
  },
  retired: {
    label: "Retired",
    pill: "red",
    Icon: CircleSlash,
    dot: undefined,
    chart: "none",
  },
};

/** The order every list and chart of statuses uses. */
export const BAND_ORDER: BandStatus[] = [
  "in_stock",
  "deployed",
  "offline",
  "low_battery",
  "recall_pending",
  "returned",
  "retired",
];

/** Lent out, but something about it needs a person. */
export const BAND_NEEDS_LOOK: BandStatus[] = [
  "offline",
  "low_battery",
  "recall_pending",
];
