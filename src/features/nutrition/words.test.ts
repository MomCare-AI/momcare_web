import { describe, expect, it } from "vitest";

import { ApiError } from "@/core/api/request";

import {
  HOMEMADE,
  NOT_LOGGED_DAY,
  PARTIAL_DAY,
  ROTI,
  SCORED_DAY,
  ZONE,
} from "./testing/nutrition";
import {
  componentText,
  dayTitle,
  fromFor,
  isFeatureOff,
  nutrientText,
  scoreBars,
  servingText,
  trimesterText,
} from "./words";

describe("the range", () => {
  // 20:00 UTC on 7 Dec is 01:00 on 8 Dec in Karachi.
  const NOW = Date.UTC(2026, 11, 7, 20, 0);

  it("sends nothing for the week, which is the server's own default", () => {
    expect(fromFor(7, ZONE, NOW)).toBeUndefined();
  });

  it("starts a longer range on the hospital's own day, counting today", () => {
    expect(fromFor(14, ZONE, NOW)).toBe("2026-11-25");
    expect(fromFor(30, ZONE, NOW)).toBe("2026-11-09");
  });

  it("uses the hospital's clock, not the viewer's", () => {
    expect(fromFor(14, "America/New_York", NOW)).toBe("2026-11-24");
  });

  it("stays inside the server's 31 days even when its day is one ahead of ours", () => {
    // From our "today" minus 29 to the server's today one day later is 31 days: allowed.
    const from = fromFor(30, "America/New_York", NOW) as string;
    const ours = new Date(`${from}T00:00:00Z`).getTime();
    const theirs = new Date("2026-12-08T00:00:00Z").getTime();
    expect((theirs - ours) / 86400000 + 1).toBeLessThanOrEqual(31);
  });
});

describe("foods", () => {
  it("lists the figures a food has, in a fixed order, with whole numbers kept whole", () => {
    expect(nutrientText(ROTI)).toBe(
      "Energy 240 kcal, Protein 7.5 g, Carbohydrate 46.2 g, Fat 3 g, Fibre 5.1 g, Calcium 20 mg, Iron 2.4 mg, Sodium 4 mg"
    );
  });

  it("leaves out a figure the table did not have rather than showing zero", () => {
    expect(
      nutrientText({
        ...ROTI,
        nutrients: { ...ROTI.nutrients, fat_g: null, iron_mg: null },
      })
    ).not.toMatch(/Fat|Iron/);
    expect(
      nutrientText({ ...ROTI, nutrients: { ...ROTI.nutrients, fat_g: 0 } })
    ).toContain("Fat 0 g");
  });

  it("says plainly when a food has no data at all", () => {
    expect(nutrientText(HOMEMADE)).toBe("No nutrient data for this food");
  });

  it("gives the count with the serving", () => {
    expect(servingText(ROTI)).toBe("2 × 1 roti (40 g)");
    expect(servingText({ ...ROTI, servings: 1.5 })).toBe("1.5 × 1 roti (40 g)");
  });

  it("falls back to the grams, then to a bare count, then to nothing", () => {
    expect(servingText({ ...ROTI, serving_description: "" })).toBe("2 × 40 g");
    expect(
      servingText({ ...ROTI, serving_description: "", serving_grams: null })
    ).toBe("2 servings");
    expect(
      servingText({
        ...ROTI,
        serving_description: "",
        serving_grams: null,
        servings: 1,
      })
    ).toBe("1 serving");
    expect(servingText(HOMEMADE)).toBe("");
  });

  it("keeps the serving alone when the count is not known", () => {
    expect(servingText({ ...ROTI, servings: null })).toBe("1 roti (40 g)");
  });
});

describe("what was counted", () => {
  const find = (n: string) =>
    SCORED_DAY.components.find((c) => c.nutrient === n)!;

  it("shows the amount against its target", () => {
    expect(componentText(find("protein_g"))).toBe("19.5 of 71 g");
  });

  it("says 'at least' when some food had no figure for it", () => {
    expect(componentText(PARTIAL_DAY.components[0])).toBe("At least 0 of 71 g");
  });

  it("states a limit as a limit, never as a target", () => {
    expect(componentText(find("sodium_mg"))).toBe(
      "8 mg counted, limit 2300 mg"
    );
    expect(componentText(PARTIAL_DAY.components[1])).toBe(
      "At least 3100 mg counted, limit 2300 mg"
    );
  });

  it("gives only the target when nothing was counted", () => {
    expect(componentText({ ...find("protein_g"), counted: null })).toBe(
      "Target 71 g"
    );
    expect(componentText({ ...find("sodium_mg"), counted: null })).toBe(
      "At most 2300 mg"
    );
  });
});

describe("dates and words", () => {
  it("names the day with its weekday, never shifted by a zone", () => {
    expect(dayTitle("2026-12-07")).toBe("Mon 7 Dec 2026");
    expect(dayTitle("2026-01-01")).toBe("Thu 1 Jan 2026");
  });

  it("leaves something that is not a date as it is", () => {
    expect(dayTitle("soon")).toBe("soon");
  });

  it("names the trimester, and nothing when it is not known", () => {
    expect(trimesterText(1)).toBe("first trimester");
    expect(trimesterText(2)).toBe("second trimester");
    expect(trimesterText(3)).toBe("third trimester");
    expect(trimesterText(null)).toBe("");
  });

  it("knows a switched-off feature by the server's code, not by its status alone", () => {
    expect(isFeatureOff(new ApiError("off", 403, "feature_disabled"))).toBe(
      true
    );
    expect(isFeatureOff(new ApiError("no", 403, "permission_denied"))).toBe(
      false
    );
    expect(isFeatureOff(new Error("off"))).toBe(false);
  });
});

describe("the score chart", () => {
  it("draws the days oldest first, and gives a day with nothing logged no bar and its own words", () => {
    const bars = scoreBars([SCORED_DAY, NOT_LOGGED_DAY, PARTIAL_DAY]);
    expect(bars.map((b) => [b.key, b.parts[0].value])).toEqual([
      ["2026-12-05", 0],
      ["2026-12-06", 0],
      ["2026-12-07", 72],
    ]);
    expect(bars[1].title).toBe("Sun 6 Dec 2026: nothing logged");
    expect(bars[2].title).toBe("Mon 7 Dec 2026");
    expect(bars[2].label).toBe("7 Dec");
  });
});
