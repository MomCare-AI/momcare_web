import { describe, expect, it } from "vitest";

import {
  datesBetween,
  dateOf,
  hoursFor,
  nextUp,
  overUnmarked,
  placeOnDay,
  visitBars,
} from "./schedule";

const ZONE = "Asia/Karachi";
const zoneOf = () => ZONE;
const at = (from: string, to: string, day = "2026-12-22") => ({
  starts_at: `${day}T${from}:00Z`,
  ends_at: `${day}T${to}:00Z`,
});

describe("placing visits on a day", () => {
  it("reads the branch's clock, not the browser's", () => {
    // 20:30 UTC is 01:30 the next day in Karachi.
    expect(dateOf("2026-12-22T20:30:00Z", ZONE)).toBe("2026-12-23");
    expect(placeOnDay([at("04:30", "05:00")], zoneOf)[0]).toMatchObject({
      start: 9 * 60 + 30,
      end: 10 * 60,
    });
  });

  it("sets visits at the same time side by side, and the next one alone again", () => {
    const placed = placeOnDay(
      [at("04:00", "05:00"), at("04:30", "05:30"), at("06:00", "06:30")],
      zoneOf
    );
    expect(placed.map((p) => [p.lane, p.lanes])).toEqual([
      [0, 2],
      [1, 2],
      [0, 1],
    ]);
  });

  it("puts a visit that starts when another ends under it, not beside it", () => {
    expect(
      placeOnDay([at("04:00", "04:30"), at("04:30", "05:00")], zoneOf).every(
        (p) => p.lanes === 1
      )
    ).toBe(true);
  });

  it("stops a visit that runs past midnight at the end of its day", () => {
    expect(placeOnDay([at("18:45", "19:30")], zoneOf)[0].end).toBe(24 * 60);
  });

  it("draws the clinic day, and longer only when something needs it", () => {
    expect(hoursFor([])).toEqual({ from: 8, to: 16 });
    expect(hoursFor([{ start: 6 * 60 + 30, end: 19 * 60 + 10 }])).toEqual({
      from: 6,
      to: 20,
    });
  });
});

describe("visits per day", () => {
  it("counts each visit on its own date, by video and in person", () => {
    const dates = datesBetween("2026-12-22", "2027-01-30", 3);
    expect(dates).toEqual(["2026-12-22", "2026-12-23", "2026-12-24"]);
    const bars = visitBars(
      [
        { ...at("04:00", "05:00"), mode: "video", location_id: "l" },
        { ...at("20:30", "21:00"), mode: "in_person", location_id: "l" },
      ],
      dates,
      zoneOf
    );
    expect(bars.map((b) => b.parts.map((p) => p.value))).toEqual([
      [0, 1],
      [1, 0],
      [0, 0],
    ]);
  });
});

describe("who is next", () => {
  it("lists booked visits not over yet, soonest first", () => {
    const now = Date.parse("2026-12-22T10:15:00Z");
    const visit = (
      id: string,
      from: string,
      to: string,
      status = "booked"
    ) => ({
      id,
      status: status as "booked",
      ...at(from, to),
    });
    const rows = [
      visit("later", "16:00", "16:30"),
      visit("over", "09:00", "09:30"),
      visit("now", "10:00", "10:45"),
      visit("seen", "11:00", "11:30", "completed"),
      visit("next", "11:00", "11:30"),
    ];
    expect(nextUp(rows, 2, now).map((a) => a.id)).toEqual(["now", "next"]);
    expect(nextUp(rows, 5, now).map((a) => a.id)).toEqual([
      "now",
      "next",
      "later",
    ]);
    expect(overUnmarked(rows, 3, now).map((a) => a.id)).toEqual(["over"]);
  });
});
