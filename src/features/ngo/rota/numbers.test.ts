import { describe, expect, it } from "vitest";

import { expiryBars, onDay, shiftHours } from "./numbers";
import type { TrainingRecord } from "./types";

const local = (day: number, hour: number) =>
  new Date(2026, 11, day, hour).toISOString();

describe("a shift on its day", () => {
  it("lies where its hours are", () => {
    expect(
      onDay({ starts_at: local(8, 6), ends_at: local(8, 18) }, "2026-12-08")
    ).toEqual({ left: 25, width: 50 });
  });

  it("is cut at midnight on both sides", () => {
    const night = { starts_at: local(7, 18), ends_at: local(8, 6) };
    expect(onDay(night, "2026-12-07")).toEqual({ left: 75, width: 25 });
    expect(onDay(night, "2026-12-08")).toEqual({ left: 0, width: 25 });
  });

  it("names the date only when it starts on another day", () => {
    const night = { starts_at: local(7, 18), ends_at: local(8, 6) };
    expect(shiftHours(night, "2026-12-07")).toBe("18:00 to 06:00");
    expect(shiftHours(night, "2026-12-08")).toBe("7 Dec 2026, 18:00 to 06:00");
  });
});

describe("when certificates run out", () => {
  const record = (status: string, days_to_expiry: number | null) =>
    ({ status, days_to_expiry }) as TrainingRecord;

  it("puts every record in exactly one group", () => {
    const records = [
      record("expired", -3),
      record("expiring", 0),
      record("expiring", 29),
      record("valid", 91),
      record("valid", 900),
      record("no_expiry", null),
    ];
    const totals = Object.fromEntries(
      expiryBars(records).map((b) => [
        b.key,
        b.parts.reduce((n, p) => n + p.value, 0),
      ])
    );
    expect(totals).toEqual({
      past: 1,
      "30": 2,
      "90": 0,
      "180": 1,
      "365": 0,
      later: 1,
      never: 1,
    });
  });
});
