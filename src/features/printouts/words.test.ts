import { describe, expect, it } from "vitest";

import { ApiError } from "@/core/api/request";

import { isBuilding, isFeatureOff, linkLife } from "./words";

describe("linkLife", () => {
  it("says a link's life in minutes, or in seconds when it is under a minute", () => {
    expect(linkLife(300)).toBe("5 minutes");
    expect(linkLife(60)).toBe("1 minute");
    expect(linkLife(90)).toBe("2 minutes");
    expect(linkLife(59)).toBe("59 seconds");
    expect(linkLife(1)).toBe("1 second");
  });
});

describe("isBuilding", () => {
  it("is true only while the file is queued or being built", () => {
    expect(isBuilding("queued")).toBe(true);
    expect(isBuilding("running")).toBe(true);
    expect(isBuilding("ready")).toBe(false);
    expect(isBuilding("failed")).toBe(false);
    expect(isBuilding("expired")).toBe(false);
  });
});

describe("isFeatureOff", () => {
  it("knows the switched-off refusal by its code and nothing else", () => {
    expect(isFeatureOff(new ApiError("x", 403, "feature_disabled"))).toBe(true);
    expect(isFeatureOff(new ApiError("x", 403, "forbidden"))).toBe(false);
    expect(isFeatureOff(null)).toBe(false);
  });
});
