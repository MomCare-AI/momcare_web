import { readingAge, type Device, type WindowQuality } from "./types";

/** Why a band's readings are not clinically validated, in words. */
const UNVERIFIED_REASON: Record<string, string> = {
  no_model: "no device model on record",
  model_retired: "its model has been retired",
  model_not_validated: "its model has not been validated",
  firmware_not_validated: "this firmware version has not been validated",
};

export interface BandHealth {
  connection: string;
  paired: string;
  battery: string;
  firmware: string | null;
  lastData: { text: string; stale: boolean };
  /** Set only when the band is not validated. */
  unverified: string | null;
}

/**
 * What the band is reporting, with absence stated as absence: no battery report
 * is never "0 %", and a band that never sent data is never "Connected".
 */
export function bandHealth(device: Device): BandHealth {
  const hasData = Boolean(device.last_data_at);
  return {
    connection: device.connection_status_display || "Connection unknown",
    paired: device.is_paired ? "Paired" : "Not paired yet",
    battery:
      typeof device.battery_pct === "number"
        ? `Battery ${device.battery_pct}%`
        : "Battery: no report",
    firmware: device.firmware ? `Firmware ${device.firmware}` : null,
    lastData: hasData
      ? (() => {
          const age = readingAge(device.last_data_at as string);
          return { text: `Last data ${age.text}`, stale: age.stale };
        })()
      : { text: "No data yet", stale: false },
    unverified: device.unverified_reason
      ? `Unverified band: readings not clinically validated (${
          UNVERIFIED_REASON[device.unverified_reason] ??
          device.unverified_reason
        })`
      : null,
  };
}

const WINDOW_QUALITY: Record<string, string> = {
  complete: "Complete window",
  partial: "Partial window: some vitals had too few samples",
  insufficient: "Insufficient window: no vital had enough samples",
  empty: "Empty window: no usable samples",
};

export function windowQualityText(q: WindowQuality | undefined): string | null {
  return q ? (WINDOW_QUALITY[q] ?? q) : null;
}

/** "09:00-09:05" in the viewer's time zone, or null when it is not a window. */
export function windowSpan(
  start: string | null | undefined,
  end: string | null | undefined
): string | null {
  if (!start || !end) return null;
  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  return `${fmt(start)}-${fmt(end)}`;
}
