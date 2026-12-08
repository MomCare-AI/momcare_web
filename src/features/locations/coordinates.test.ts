import { describe, expect, it } from "vitest";

import { LOCATED, SITE } from "./testing/locations";
import {
  checkCoordinates,
  coordinateField,
  hasCoordinates,
} from "./coordinates";

const ok = (lat: string, lon: string) => {
  const r = checkCoordinates(lat, lon);
  if (!r.ok) throw new Error(r.problem);
  return [r.latitude, r.longitude];
};
const problem = (lat: string, lon: string) => {
  const r = checkCoordinates(lat, lon);
  return r.ok ? null : r.problem;
};

describe("checkCoordinates", () => {
  it("takes two numbers", () => {
    expect(ok("24.8607", "67.0011")).toEqual(["24.8607", "67.0011"]);
  });

  it("clears the position when both are empty", () => {
    expect(ok("", "")).toEqual([null, null]);
    expect(ok("  ", " ")).toEqual([null, null]);
  });

  it("refuses one without the other", () => {
    const sentence =
      "Give both the latitude and the longitude, or leave both empty.";
    expect(problem("24.8", "")).toBe(sentence);
    expect(problem("", "67.0")).toBe(sentence);
    expect(problem("24.8", "   ")).toBe(sentence);
  });

  it("allows the edges of the world and refuses past them", () => {
    expect(ok("90", "180")).toEqual(["90", "180"]);
    expect(ok("-90", "-180")).toEqual(["-90", "-180"]);
    expect(problem("90.000001", "10")).toBe(
      "Latitude must be between -90 and 90."
    );
    expect(problem("-91", "10")).toBe("Latitude must be between -90 and 90.");
    expect(problem("10", "180.000001")).toBe(
      "Longitude must be between -180 and 180."
    );
    expect(problem("10", "-181")).toBe(
      "Longitude must be between -180 and 180."
    );
  });

  it("checks the latitude before the longitude", () => {
    expect(problem("100", "200")).toBe("Latitude must be between -90 and 90.");
  });

  it("allows six decimal places and refuses seven", () => {
    expect(ok("24.860700", "67.001100")).toEqual(["24.860700", "67.001100"]);
    expect(problem("24.8607001", "67")).toMatch(
      /^Latitude must be a number with up to 6 decimal places/
    );
    expect(problem("24", "67.0011001")).toMatch(
      /^Longitude must be a number with up to 6 decimal places/
    );
  });

  it("refuses what is not a plain number", () => {
    for (const bad of [
      "abc",
      "24.8.6",
      "+24.8",
      "24.",
      ".5",
      "1e2",
      "24 8",
      "--3",
    ])
      expect(problem(bad, "10"), bad).toMatch(/^Latitude must be a number/);
    expect(problem("10", "east")).toMatch(/^Longitude must be a number/);
  });

  it("says the writing is wrong, not the range, for a whole part of four digits", () => {
    // 1234 is also past 90, but the number itself is badly written: that is what the person is told.
    expect(problem("1234", "10")).toMatch(
      /^Latitude must be a number with up to 6 decimal places/
    );
    expect(problem("1234.5", "10")).toMatch(
      /^Latitude must be a number with up to 6 decimal places/
    );
    expect(problem("10", "1234")).toMatch(
      /^Longitude must be a number with up to 6 decimal places/
    );
    // Three digits is still a number, only out of range.
    expect(problem("123", "10")).toBe("Latitude must be between -90 and 90.");
  });

  it("reads a decimal comma", () => {
    expect(ok("24,8607", "67,0011")).toEqual(["24.8607", "67.0011"]);
  });

  it("trims spaces round the numbers", () => {
    expect(ok("  24.8607 ", " 67.0011  ")).toEqual(["24.8607", "67.0011"]);
  });

  it("writes the number tidily", () => {
    expect(ok("024.80", "067")).toEqual(["24.80", "67"]);
    expect(ok("-0.0", "0")).toEqual(["0.0", "0"]);
    expect(ok("-005.5", "-0.25")).toEqual(["-5.5", "-0.25"]);
  });
});

describe("the stored position", () => {
  it("fills the field with what is stored, or nothing", () => {
    expect(coordinateField("24.860700")).toBe("24.860700");
    expect(coordinateField(24.8607)).toBe("24.8607");
    expect(coordinateField(0)).toBe("0");
    expect(coordinateField(null)).toBe("");
    expect(coordinateField(undefined)).toBe("");
  });

  it("is set only when both numbers are", () => {
    expect(hasCoordinates(SITE)).toBe(false);
    expect(hasCoordinates(LOCATED)).toBe(true);
    expect(hasCoordinates({ latitude: "1", longitude: null })).toBe(false);
    expect(hasCoordinates({ latitude: 0, longitude: 0 })).toBe(true);
  });
});
