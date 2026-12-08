import type { Device } from "@/features/monitoring/types";

/** What a hospital can set on a band: back in stock, returned, faulty or lost. Wearing one is set by assigning it. */
export type SettableStatus = "in_stock" | "returned" | "faulty" | "lost";

/** One calendar month of a band's data: how many days it delivered a measured window, and how many windows. */
export interface CoverageMonth {
  /** `2026-12`, newest first. */
  month: string;
  reading_days: number;
  windows: number;
}

/** `GET /api/devices/{id}/coverage/?months=`; days are counted in `timezone` (the wearer's clinic, else the hospital's). */
export interface DeviceCoverage {
  device_id: string;
  timezone: string;
  months: CoverageMonth[];
}

export type { Device };
