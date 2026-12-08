import { describe, expect, it } from "vitest";

import { bandHealth, windowQualityText } from "./bandStatus";
import type { Device } from "./types";

const base = {
  id: "d1",
  serial_number: "WOKWI-BAND-01",
  status: "assigned",
  status_display: "Assigned",
} as Device;

describe("bandHealth", () => {
  it("shows a connected band with battery, firmware and recent data", () => {
    const h = bandHealth({
      ...base,
      is_paired: true,
      connection_status: "connected",
      connection_status_display: "Connected",
      battery_pct: 97,
      firmware: "0.3.0-sim",
      last_data_at: new Date(Date.now() - 4 * 60000).toISOString(),
    });
    expect(h.connection).toBe("Connected");
    expect(h.paired).toBe("Paired");
    expect(h.battery).toBe("Battery 97%");
    expect(h.firmware).toBe("Firmware 0.3.0-sim");
    expect(h.lastData.text).toBe("Last data 4 min ago");
    expect(h.unverified).toBeNull();
  });

  it("states absence as absence, never 0 % or Connected", () => {
    const h = bandHealth({ ...base, battery_pct: null, last_data_at: null });
    expect(h.battery).toBe("Battery: no report");
    expect(h.lastData.text).toBe("No data yet");
    expect(h.firmware).toBeNull();
    expect(h.paired).toBe("Not paired yet");
    expect(h.connection).not.toMatch(/^Connected$/);
  });

  it("explains why a band is unverified", () => {
    const h = bandHealth({
      ...base,
      unverified_reason: "firmware_not_validated",
    });
    expect(h.unverified).toMatch(/not clinically validated/);
    expect(h.unverified).toMatch(/firmware version has not been validated/);
  });
});

describe("windowQualityText", () => {
  it("names each quality in words", () => {
    expect(windowQualityText("partial")).toMatch(/too few samples/);
    expect(windowQualityText("insufficient")).toMatch(/no vital had enough/);
    expect(windowQualityText("")).toBeNull();
  });
});
