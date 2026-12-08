import { describe, expect, it } from "vitest";

import { buildBoundsPayload } from "./payload";
import type { EffectiveBound } from "./types";

const bound = (over: Partial<EffectiveBound> = {}): EffectiveBound => ({
  metric: "heart_rate",
  label: "Heart rate",
  unit: "bpm",
  normal_min: 50,
  normal_max: 110,
  severe_low: 40,
  severe_high: 130,
  severe_high_operator: ">=",
  platform_normal_min: 50,
  platform_normal_max: 110,
  source_level: "platform",
  is_custom: false,
  updated_at: null,
  updated_by_name: null,
  ...over,
});

describe("buildBoundsPayload", () => {
  it("sends only the metrics whose value changed", () => {
    const rows = [
      bound(),
      bound({ metric: "spo2", normal_min: 95, normal_max: null }),
    ];
    const out = buildBoundsPayload(rows, {
      heart_rate: { min: "55", max: "110" },
      spo2: { min: "95", max: "" },
    });
    expect(out.errors).toEqual({});
    expect(out.bounds).toEqual([
      { metric: "heart_rate", normal_min: 55, normal_max: 110 },
    ]);
  });

  it("sends both sides null to reset a metric", () => {
    const out = buildBoundsPayload([bound()], {
      heart_rate: { min: "", max: "", reset: true },
    });
    expect(out.bounds).toEqual([
      { metric: "heart_rate", normal_min: null, normal_max: null },
    ]);
  });

  it("refuses typing mistakes before anything is sent", () => {
    const out = buildBoundsPayload([bound()], {
      heart_rate: { min: "abc", max: "110" },
    });
    expect(out.bounds).toEqual([]);
    expect(out.errors.heart_rate).toMatch(/number/);
  });

  it("refuses a lower limit that is not below the upper limit", () => {
    const out = buildBoundsPayload([bound()], {
      heart_rate: { min: "110", max: "110" },
    });
    expect(out.errors.heart_rate).toMatch(/below/);
  });

  it("leaves the platform's severe lines out of every request", () => {
    const out = buildBoundsPayload([bound()], {
      heart_rate: { min: "52", max: "108" },
    });
    expect(Object.keys(out.bounds[0]).sort()).toEqual([
      "metric",
      "normal_max",
      "normal_min",
    ]);
  });
});
