import { describe, expect, it } from "vitest";

import { alertDays, raisedWithin, shortTime, typicalAnswer } from "./trend";
import type { Alert } from "./types";

const NOW = new Date(2026, 11, 22, 9).getTime();
const at = (day: number, hour = 8) =>
  new Date(2026, 11, day, hour).toISOString();

const alert = (raised_at: string, more: Partial<Alert> = {}) =>
  ({
    id: raised_at,
    level: "high",
    acknowledged_at: null,
    raised_at,
    ...more,
  }) as Alert;

const ALERTS = [
  alert(at(22)),
  alert(at(22, 7), { level: "medium", acknowledged_at: at(22, 8) }),
  alert(at(20), { acknowledged_at: at(20, 11) }),
  alert(at(1)),
];

describe("alerts per day", () => {
  it("counts each alert on the day it was raised, and keeps quiet days", () => {
    const days = alertDays(ALERTS, 7, NOW);
    expect(days).toHaveLength(7);
    expect(
      days.map((d) => d.parts.reduce((sum, p) => sum + p.value, 0))
    ).toEqual([0, 0, 0, 0, 1, 0, 2]);
    expect(days[6].title).toBe("Tue 22 Dec");
  });

  it("always names today on a long axis", () => {
    const days = alertDays(ALERTS, 30, NOW);
    expect(days[29].label).toBe("22 Dec");
    expect(days[28].label).toBe("");
  });

  it("leaves out what was raised before the range", () => {
    expect(raisedWithin(ALERTS, 14, NOW)).toHaveLength(3);
  });

  it("takes the middle answer time, and none when nobody has answered", () => {
    expect(typicalAnswer(ALERTS)).toBe(120);
    expect(typicalAnswer([ALERTS[0]])).toBeNull();
    expect(shortTime(120)).toBe("2h");
  });
});
