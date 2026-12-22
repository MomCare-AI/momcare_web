import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  ease,
  evenly,
  heel,
  pointAt,
  reachBack,
  SLIM,
  TALL,
  whenAt,
  WIDE,
} from "./lifeline";

describe("the line on the sign-in pages", () => {
  it.each([
    ["beside the form", WIDE],
    ["in a squarer window", TALL],
    ["above the form", SLIM],
  ])("passes through its four stations in order, %s", (_, line) => {
    expect(line.stops).toHaveLength(4);
    expect([...line.stops].sort((a, b) => a - b)).toEqual(line.stops);
    line.stops.forEach((stop, i) => {
      const [x, y] = pointAt(line, stop);
      const { x: sx, y: sy } = line.stations[i];
      expect(Math.hypot(x - sx, y - sy)).toBeLessThan(line.w * 0.01);
    });
  });

  it("ends at the edge the form touches", () => {
    expect(pointAt(WIDE, 1)[0]).toBe(WIDE.w);
    expect(pointAt(TALL, 1)[0]).toBe(TALL.w);
    expect(pointAt(SLIM, 1)[1]).toBe(SLIM.h);
  });

  it.each([
    ["wide", WIDE],
    ["squarer", TALL],
  ])("leaves the third station clear of the child, %s", (_, line) => {
    const { x } = line.stations[2];
    expect(x - line.stationSize / 2 - heel(line)).toBeGreaterThan(10);
  });

  it("reaches back to a child further left without moving a station", () => {
    const line = reachBack(WIDE, 190);
    expect(pointAt(line, 0)).toEqual([190, 540]);
    line.stops.forEach((stop, i) => {
      const [x, y] = pointAt(line, stop);
      expect(
        Math.hypot(x - WIDE.stations[i].x, y - WIDE.stations[i].y)
      ).toBeLessThan(8);
    });
    expect(reachBack(WIDE, WIDE.path[0][0])).toBe(WIDE);
  });

  it("spaces its points evenly", () => {
    const points = evenly(
      [
        [0, 0],
        [10, 0],
        [10, 30],
      ],
      4
    );
    expect(points).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
      [10, 20],
      [10, 30],
    ]);
  });

  it("knows when the o reaches a station", () => {
    for (const p of [0, 0.2, 0.5, 0.83, 1])
      expect(ease(whenAt(p))).toBeCloseTo(p, 6);
  });
});

it("never shows or hides a drawing by a container rule, which restarts its entrance", () => {
  const css = readFileSync("src/shared/auth/authStage.module.css", "utf8");
  expect(css).toContain(".tall");
  expect(css).not.toMatch(/@container[^{]*\{/);
});
