import { describe, expect, it } from "vitest";

import {
  bandOf,
  duration,
  pickLabel,
  pickPatients,
  riskSlices,
  viewBars,
  viewFigures,
} from "./listCharts";
import type { PatientListItem } from "./types";

const NOW = new Date("2026-12-22T09:00:00Z").getTime();
const ago = (days: number) =>
  new Date(NOW - days * 24 * 3_600_000).toISOString();

const patient = (id: string, more: Partial<PatientListItem>) =>
  ({
    id,
    gestational_age_display: null,
    pregnancy_status: "active",
    risk_latest_level: "not_assessed",
    risk_this_month_level: "not_assessed",
    last_reading_at: null,
    last_monitoring_contact_at: null,
    monitoring_seconds_this_month: 0,
    ...more,
  }) as unknown as PatientListItem;

const LIST = [
  patient("a", {
    gestational_age_display: "30w 2d",
    risk_latest_level: "high",
    risk_this_month_level: "medium",
    last_reading_at: ago(0.2),
    last_monitoring_contact_at: ago(5),
    monitoring_seconds_this_month: 1500,
  }),
  patient("b", {
    gestational_age_display: "37w 6d",
    risk_latest_level: "low",
    last_reading_at: ago(9),
    monitoring_seconds_this_month: 60,
  }),
  patient("c", { gestational_age_display: "3w 1d" }),
  patient("d", { pregnancy_status: null, risk_latest_level: "medium" }),
  patient("e", {
    gestational_age_display: "40w 0d",
    pregnancy_status: "delivered",
    risk_latest_level: "low",
  }),
];

const totals = (view: Parameters<typeof viewBars>[0]) =>
  viewBars(view, LIST, NOW).map((bar) =>
    bar.parts.reduce((sum, part) => sum + part.value, 0)
  );

describe("the Overview's charts", () => {
  it("counts each current pregnancy once, in its own weeks", () => {
    expect(totals("weeks")).toEqual([1, 0, 0, 0, 0, 0, 1, 0, 1]);
  });

  it("leaves out patients with no pregnancy or one that has ended", () => {
    expect(bandOf("weeks", LIST[3], NOW)).toBeNull();
    expect(bandOf("weeks", LIST[4], NOW)).toBeNull();
  });

  it("puts a patient who was never read under Never, not under a time", () => {
    expect(totals("reading")).toEqual([1, 0, 0, 1, 0, 0, 3]);
    expect(totals("call")).toEqual([0, 0, 1, 0, 0, 0, 4]);
  });

  it("splits every bar by latest risk", () => {
    const week29 = viewBars("weeks", LIST, NOW)[6];
    expect(week29.parts.find((p) => p.key === "high")?.value).toBe(1);
  });

  it("sums up each view in real numbers", () => {
    expect(viewFigures("weeks", LIST, NOW).map((f) => f.value)).toEqual([
      "3",
      "2",
      "1",
    ]);
    expect(viewFigures("reading", LIST, NOW).map((f) => f.value)).toEqual([
      "1",
      "1",
      "3",
    ]);
    expect(viewFigures("time", LIST, NOW).map((f) => f.value)).toEqual([
      "26m",
      "5m",
      "3",
    ]);
    expect(duration(135)).toBe("2h 15m");
  });

  it("keeps patients nobody has assessed as a part of their own", () => {
    const values = (by: "risk" | "month") =>
      riskSlices(LIST, by).map((s) => s.value);
    expect(values("risk")).toEqual([1, 1, 2, 1]);
    expect(values("month")).toEqual([0, 1, 0, 4]);
  });

  it("lists exactly the patients a bar or a level counted", () => {
    const ids = (pick: Parameters<typeof pickPatients>[1]) =>
      pickPatients(LIST, pick, NOW).map((p) => p.id);
    expect(ids({ by: "weeks", key: "7" })).toEqual(["a"]);
    expect(ids({ by: "reading", key: "never" })).toEqual(["c", "d", "e"]);
    expect(ids({ by: "risk", key: "none" })).toEqual(["c"]);
    expect(ids({ by: "month", key: "medium" })).toEqual(["a"]);
    expect(pickPatients(LIST, null)).toBe(LIST);
  });

  it("names what was picked", () => {
    expect(pickLabel({ by: "weeks", key: "7" })).toBe("Weeks 29–32");
    expect(pickLabel({ by: "reading", key: "never" })).toBe("No reading yet");
    expect(pickLabel({ by: "risk", key: "high" })).toBe("High risk");
    expect(pickLabel({ by: "month", key: "none" })).toBe(
      "Not assessed this month"
    );
    expect(pickLabel(null)).toBeNull();
  });
});
