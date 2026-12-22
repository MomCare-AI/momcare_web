import { describe, expect, it } from "vitest";

import {
  BARE_PLAN,
  CHANGED,
  MOVEMENT_REDUCED,
  MOVEMENT_REDUCED_NO_ALERT,
  MOVEMENT_USUAL,
  PLAN,
  REVIEWED,
  SESSION,
  SESSION_ONE,
  ZONE,
} from "./testing/companion";
import {
  CHANGED_AFTER_REVIEW,
  NOTE_MAX,
  OFF,
  ambulanceText,
  buildReview,
  contractionLine,
  dayOn,
  intervalBars,
  isFeatureOff,
  moneyText,
  movementBars,
  movementLine,
  personText,
  placeText,
  reviewProblem,
  reviewText,
  secondsText,
} from "./words";

describe("whole seconds, as a person says them", () => {
  it("says seconds below a minute, minutes below an hour, then hours", () => {
    expect(secondsText(0)).toBe("0 s");
    expect(secondsText(45)).toBe("45 s");
    expect(secondsText(59)).toBe("59 s");
    expect(secondsText(60)).toBe("1 min");
    expect(secondsText(95)).toBe("1 min 35 s");
    expect(secondsText(300)).toBe("5 min");
    expect(secondsText(3599)).toBe("59 min 59 s");
    expect(secondsText(3600)).toBe("1 h");
    expect(secondsText(3720)).toBe("1 h 2 min");
  });

  it("rounds a fraction to the nearest second and never goes below zero", () => {
    expect(secondsText(44.6)).toBe("45 s");
    expect(secondsText(-5)).toBe("0 s");
  });

  it("says nothing for no number", () => {
    expect(secondsText(null)).toBeNull();
  });
});

describe("a contraction session in numbers only", () => {
  it("gives how many, over how long, how long each was and how far apart they start", () => {
    expect(contractionLine(SESSION.numbers)).toBe(
      "3 contractions over 20 minutes, on average 1 min 2 s long, starting every 9 min 30 s."
    );
  });

  it("says a single contraction without an interval", () => {
    expect(contractionLine(SESSION_ONE.numbers)).toBe(
      "1 contraction, 45 s long."
    );
  });

  it("says when none were timed", () => {
    expect(
      contractionLine({
        ...SESSION.numbers,
        count: 0,
        average_duration_seconds: null,
        average_interval_seconds: null,
        session_minutes: null,
      })
    ).toBe("No contractions were timed.");
  });

  it("leaves out what the server could not work out", () => {
    expect(
      contractionLine({
        ...SESSION.numbers,
        session_minutes: null,
        average_interval_seconds: null,
      })
    ).toBe("3 contractions, on average 1 min 2 s long.");
    expect(
      contractionLine({ ...SESSION.numbers, average_duration_seconds: null })
    ).toBe("3 contractions over 20 minutes, starting every 9 min 30 s.");
  });

  it("draws no conclusion: no word of advice or alarm", () => {
    expect(contractionLine(SESSION.numbers)).not.toMatch(
      /call|come in|labour|regular|urgent|danger/i
    );
  });
});

describe("a baby-movement log in one line", () => {
  it("gives the pattern, how long she watched and her own count", () => {
    expect(movementLine(MOVEMENT_USUAL)).toBe(
      "As usual · watched for 30 minutes · 10 movements counted"
    );
  });

  it("says one movement in the singular", () => {
    expect(movementLine({ ...MOVEMENT_USUAL, movements_counted: 1 })).toBe(
      "As usual · watched for 30 minutes · 1 movement counted"
    );
  });

  it("keeps a count of zero, which is an answer", () => {
    expect(movementLine({ ...MOVEMENT_USUAL, movements_counted: 0 })).toBe(
      "As usual · watched for 30 minutes · 0 movements counted"
    );
  });

  it("leaves out what she did not give", () => {
    expect(
      movementLine({
        ...MOVEMENT_REDUCED,
        duration_minutes: null,
        movements_counted: null,
      })
    ).toBe("Less than usual");
  });
});

describe("the ambulance sentence", () => {
  it("says yes, no and unknown apart, and never reads unknown as no", () => {
    expect(ambulanceText(true)).toBe(
      "An ambulance from a verified NGO covers her area."
    );
    expect(ambulanceText(false)).toBe(
      "No verified NGO ambulance is known to cover her area."
    );
    expect(ambulanceText(null)).toBe("Not known: her area is not on file.");
  });
});

describe("money set aside", () => {
  it("is a word, never an amount, and 'not said' when she did not say", () => {
    expect(moneyText("yes")).toBe("Yes");
    expect(moneyText("partly")).toBe("Partly");
    expect(moneyText("no")).toBe("No");
    expect(moneyText(null)).toBe("Not said");
  });
});

describe("a person and their number", () => {
  it("gives both, or whichever she gave, or nothing", () => {
    expect(personText("Sana", "0300 1234567")).toBe("Sana, 0300 1234567");
    expect(personText("Sana", "")).toBe("Sana");
    expect(personText("", "0300 1234567")).toBe("0300 1234567");
    expect(personText("  ", " ")).toBeNull();
  });

  it("trims what she typed", () => {
    expect(personText("  Sana ", " 0300 ")).toBe("Sana, 0300");
  });
});

describe("the place", () => {
  it("adds the facility's name when she gave one", () => {
    expect(placeText(PLAN)).toBe(
      "A hospital on MomCare, City General Hospital"
    );
    expect(placeText(BARE_PLAN)).toBe("Not decided yet");
    expect(
      placeText({ planned_place_display: "Home", planned_facility_name: "   " })
    ).toBe("Home");
  });
});

describe("whether the plan was reviewed", () => {
  it("says not yet for a plan nobody reviewed", () => {
    expect(reviewText(PLAN, ZONE)).toBe("Not reviewed yet.");
  });

  it("says when and by whom, on the hospital's clock", () => {
    expect(reviewText(REVIEWED, ZONE)).toBe(
      "Reviewed Mon 7 Dec, 11:00 by Dr Sana Malik."
    );
    expect(reviewText(REVIEWED, "America/New_York")).toBe(
      "Reviewed Mon 7 Dec, 01:00 by Dr Sana Malik."
    );
  });

  it("leaves out the reviewer when the account is no longer visible", () => {
    expect(reviewText({ ...REVIEWED, reviewed_by: null }, ZONE)).toBe(
      "Reviewed Mon 7 Dec, 11:00."
    );
  });

  it("does not read as reviewed without a time", () => {
    expect(
      reviewText({ reviewed: true, reviewed_at: null, reviewed_by: null }, ZONE)
    ).toBe("Not reviewed yet.");
    expect(
      reviewText(
        {
          reviewed: false,
          reviewed_at: "2026-12-07T06:00:00Z",
          reviewed_by: null,
        },
        ZONE
      )
    ).toBe("Not reviewed yet.");
  });

  it("names the plan that was changed afterwards", () => {
    expect(CHANGED.changed_since_review).toBe(true);
    expect(CHANGED_AFTER_REVIEW).toBe(
      "She changed her plan after the last review."
    );
  });
});

describe("the review note", () => {
  it("is optional", () => {
    expect(reviewProblem("")).toBeNull();
    expect(reviewProblem("   ")).toBeNull();
  });

  it("is refused above the server's limit, and accepted at it", () => {
    expect(reviewProblem("x".repeat(NOTE_MAX))).toBeNull();
    expect(reviewProblem("x".repeat(NOTE_MAX + 1))).toBe(
      "The note must be 1000 characters or fewer."
    );
  });

  it("counts what is kept, not the spaces around it", () => {
    expect(reviewProblem(` ${"x".repeat(NOTE_MAX)} `)).toBeNull();
  });

  it("is sent trimmed, and only when there is one", () => {
    expect(buildReview("  Discussed the transport.  ")).toEqual({
      note: "Discussed the transport.",
    });
    expect(buildReview("   ")).toEqual({});
    expect(buildReview("")).toEqual({});
  });
});

describe("a switched-off feature", () => {
  it("reads the server's code only", () => {
    expect(isFeatureOff({ code: "feature_disabled" })).toBe(true);
    expect(isFeatureOff({ code: "other" })).toBe(false);
    expect(isFeatureOff(new Error("feature_disabled"))).toBe(false);
    expect(isFeatureOff(undefined)).toBe(false);
  });

  it("has its own words for each of the three", () => {
    expect(OFF.birth_plan.title).toBe("Birth plans are switched off");
    expect(OFF.fetal_movements.title).toBe(
      "The baby-movement log is switched off"
    );
    expect(OFF.contraction_timer.title).toBe(
      "The contraction timer is switched off"
    );
    for (const o of Object.values(OFF))
      expect(o.text).toContain("Ask your platform administrator");
  });
});

describe("the lines, more closely", () => {
  it("says one contraction without a length when none was recorded, never 'null'", () => {
    expect(
      contractionLine({
        ...SESSION_ONE.numbers,
        average_duration_seconds: null,
      })
    ).toBe("1 contraction.");
  });

  it("says a log watched for no minutes as it is, rather than leaving the watching out", () => {
    expect(
      movementLine({
        ...MOVEMENT_USUAL,
        duration_minutes: 0,
        movements_counted: null,
      })
    ).toBe("As usual · watched for 0 minutes");
  });

  it("says the place with the facility's name trimmed", () => {
    expect(
      placeText({
        planned_place_display: "A hospital",
        planned_facility_name: "  City General  ",
      })
    ).toBe("A hospital, City General");
  });
});

describe("the charts", () => {
  it("counts each day's logs by what she felt, on the hospital's clock, oldest first", () => {
    const late = {
      ...MOVEMENT_USUAL,
      id: "late",
      // 20:00 UTC on the 6th is already the 7th in Karachi.
      started_at: "2026-12-06T20:00:00Z",
    };
    const bars = movementBars([MOVEMENT_USUAL, late, MOVEMENT_REDUCED], ZONE);
    expect(bars.map((b) => b.key)).toEqual(["2026-12-06", "2026-12-07"]);
    expect(bars[0].parts).toEqual([
      { key: "as_usual", value: 0 },
      { key: "less_than_usual", value: 1 },
      { key: "none", value: 0 },
    ]);
    expect(bars[1].parts[0]).toEqual({ key: "as_usual", value: 2 });
    expect(bars[1].label).toBe("7 Dec");
    // A day with no log between two that have one keeps its place, empty.
    const gap = movementBars([MOVEMENT_USUAL, MOVEMENT_REDUCED_NO_ALERT], ZONE);
    expect(gap.map((b) => b.key)).toEqual([
      "2026-12-05",
      "2026-12-06",
      "2026-12-07",
    ]);
    expect(gap[1].parts.every((p) => p.value === 0)).toBe(true);
    expect(movementBars([], ZONE)).toEqual([]);
  });

  it("reads a moment as the day it was on her hospital's clock", () => {
    expect(dayOn("2026-12-06T20:00:00Z", ZONE)).toBe("2026-12-07");
    expect(dayOn("2026-12-06T20:00:00Z", "UTC")).toBe("2026-12-06");
  });

  it("draws one bar for each gap between contractions, in minutes", () => {
    const bars = intervalBars(SESSION.numbers);
    expect(bars.map((b) => [b.label, b.parts[0].value, b.title])).toEqual([
      ["1 to 2", 10, "10 min"],
      ["2 to 3", 9, "9 min"],
    ]);
    // One contraction has no gap, so nothing is drawn.
    expect(intervalBars(SESSION_ONE.numbers)).toEqual([]);
  });
});
