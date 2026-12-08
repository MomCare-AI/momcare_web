import { describe, expect, it } from "vitest";

import { MATCHED, PULSE_ONLY, WAITING, ZONE } from "./testing/calibration";
import {
  bandText,
  buildCheck,
  checkProblem,
  cuffText,
  differenceText,
  emptyForm,
  gapText,
  voidProblem,
  type CheckForm,
} from "./words";

// 08:00 UTC is 13:00 in Karachi.
const NOW = Date.UTC(2026, 11, 7, 8, 0);

const ok = (over: Partial<CheckForm> = {}): CheckForm => ({
  device: "d1",
  measuredAt: "2026-12-07T12:30",
  method: "automated_cuff",
  referenceDevice: "Omron M7",
  systolic: "128",
  diastolic: "82",
  heartRate: "78",
  notes: "",
  ...over,
});
const problem = (over: Partial<CheckForm> = {}) =>
  checkProblem(ok(over), ZONE, NOW);

describe("a new check", () => {
  it("starts on the hospital's clock with an automated cuff and nothing filled in", () => {
    expect(emptyForm("2026-12-07T13:00")).toEqual({
      device: "",
      measuredAt: "2026-12-07T13:00",
      method: "automated_cuff",
      referenceDevice: "",
      systolic: "",
      diastolic: "",
      heartRate: "",
      notes: "",
    });
  });

  it("is accepted when complete", () => {
    expect(problem()).toBeNull();
  });

  it("asks for the band first", () => {
    expect(problem({ device: "" })).toBe("Choose the band.");
  });

  it("asks for the time, and refuses one that is not a time", () => {
    expect(problem({ measuredAt: "" })).toBe("Say when the cuff measured her.");
    expect(problem({ measuredAt: "yesterday" })).toBe(
      "Say when the cuff measured her."
    );
  });

  it("refuses a time ahead of now, but allows the five minutes the server allows", () => {
    // 13:04 in Karachi is four minutes ahead of 13:00; 13:06 is six.
    expect(problem({ measuredAt: "2026-12-07T13:04" })).toBeNull();
    expect(problem({ measuredAt: "2026-12-07T13:05" })).toBeNull();
    expect(problem({ measuredAt: "2026-12-07T13:06" })).toBe(
      "A measurement cannot be in the future."
    );
  });

  it("reads the time on the hospital's clock, not the viewer's", () => {
    // 12:30 in Karachi is 07:30 UTC, half an hour ago. In New York the same text is 17:30 UTC, hours ahead.
    expect(
      checkProblem(ok({ measuredAt: "2026-12-07T12:30" }), ZONE, NOW)
    ).toBeNull();
    expect(
      checkProblem(
        ok({ measuredAt: "2026-12-07T12:30" }),
        "America/New_York",
        NOW
      )
    ).toBe("A measurement cannot be in the future.");
    // 13:30 in Karachi is 08:30 UTC, half an hour ahead.
    expect(
      checkProblem(ok({ measuredAt: "2026-12-07T13:30" }), ZONE, NOW)
    ).toBe("A measurement cannot be in the future.");
  });

  it("asks which cuff, with a name of some length and substance", () => {
    expect(problem({ referenceDevice: "" })).toBe(
      "Say which cuff was used (at least 3 characters)."
    );
    expect(problem({ referenceDevice: "  ab  " })).toBe(
      "Say which cuff was used (at least 3 characters)."
    );
    expect(problem({ referenceDevice: "abc" })).toBeNull();
    expect(problem({ referenceDevice: "---" })).toBe(
      "The cuff's name must contain letters or numbers."
    );
    // A model number alone is a name.
    expect(problem({ referenceDevice: "123" })).toBeNull();
    expect(problem({ referenceDevice: "-1-" })).toBeNull();
    expect(problem({ referenceDevice: "a".repeat(121) })).toBe(
      "The cuff's name is at most 120 characters."
    );
    expect(problem({ referenceDevice: "a".repeat(120) })).toBeNull();
  });

  it("keeps the readings inside what a person can have, with the edges allowed", () => {
    expect(problem({ systolic: "49", diastolic: "30" })).toBe(
      "Systolic pressure must be between 50 and 300."
    );
    expect(problem({ systolic: "50", diastolic: "30" })).toBeNull();
    expect(problem({ systolic: "301" })).toBe(
      "Systolic pressure must be between 50 and 300."
    );
    expect(problem({ diastolic: "19" })).toBe(
      "Diastolic pressure must be between 20 and 200."
    );
    expect(problem({ systolic: "250", diastolic: "200" })).toBeNull();
    expect(problem({ heartRate: "19" })).toBe(
      "Pulse must be between 20 and 250."
    );
    expect(problem({ heartRate: "250" })).toBeNull();
  });

  it("wants the two pressures together", () => {
    expect(problem({ systolic: "", diastolic: "82" })).toBe(
      "Give the systolic and the diastolic pressure together: one cuff reading."
    );
    expect(problem({ systolic: "128", diastolic: "" })).toBe(
      "Give the systolic and the diastolic pressure together: one cuff reading."
    );
  });

  it("wants the systolic above the diastolic", () => {
    expect(problem({ systolic: "80", diastolic: "80" })).toBe(
      "The systolic pressure must be above the diastolic."
    );
    expect(problem({ systolic: "79", diastolic: "80" })).toBe(
      "The systolic pressure must be above the diastolic."
    );
    expect(problem({ systolic: "81", diastolic: "80" })).toBeNull();
  });

  it("wants some reading: the pressure, the pulse or both", () => {
    expect(problem({ systolic: "", diastolic: "", heartRate: "" })).toBe(
      "Give the cuff's blood pressure, its pulse, or both."
    );
    expect(
      problem({ systolic: "", diastolic: "", heartRate: "78" })
    ).toBeNull();
    expect(problem({ heartRate: "" })).toBeNull();
  });

  it("limits the notes", () => {
    expect(problem({ notes: "a".repeat(1001) })).toBe(
      "Notes must be 1000 characters or fewer."
    );
    expect(problem({ notes: "a".repeat(1000) })).toBeNull();
  });

  it("is sent with the time as an instant, trimmed, and only what was filled in", () => {
    expect(
      buildCheck(
        ok({ referenceDevice: "  Omron M7  ", notes: "  seated  " }),
        ZONE
      )
    ).toEqual({
      device: "d1",
      measured_at: "2026-12-07T07:30:00.000Z",
      reference_method: "automated_cuff",
      reference_device: "Omron M7",
      reference_systolic: 128,
      reference_diastolic: 82,
      reference_heart_rate: 78,
      notes: "seated",
    });
  });

  it("leaves out a blank value rather than sending zero", () => {
    const body = buildCheck(
      ok({ systolic: "", diastolic: "", notes: "" }),
      ZONE
    );
    expect(body).not.toHaveProperty("reference_systolic");
    expect(body).not.toHaveProperty("reference_diastolic");
    expect(body).not.toHaveProperty("notes");
    expect(body.reference_heart_rate).toBe(78);
    const bpOnly = buildCheck(ok({ heartRate: "" }), ZONE);
    expect(bpOnly).not.toHaveProperty("reference_heart_rate");
  });

  it("sends the method chosen", () => {
    expect(
      buildCheck(ok({ method: "auscultation" }), ZONE).reference_method
    ).toBe("auscultation");
  });
});

describe("voiding", () => {
  it("needs a reason of at least five characters, and not more than 500", () => {
    expect(voidProblem("")).toBe(
      "Say why in at least 5 characters. The reason is kept."
    );
    expect(voidProblem("  abcd ")).toBe(
      "Say why in at least 5 characters. The reason is kept."
    );
    expect(voidProblem("abcde")).toBeNull();
    expect(voidProblem("a".repeat(500))).toBeNull();
    expect(voidProblem("a".repeat(501))).toBe(
      "The reason is at most 500 characters."
    );
  });
});

describe("how a check reads", () => {
  it("gives the cuff's pressure and pulse, and only what the cuff gave", () => {
    expect(cuffText(MATCHED)).toBe("128/82 mmHg, pulse 78");
    expect(cuffText(WAITING)).toBe("128/82 mmHg");
    expect(cuffText(PULSE_ONLY)).toBe("pulse 78");
  });

  it("gives the band's pressure and pulse to a decimal, and nothing when it gave none", () => {
    expect(bandText(MATCHED)).toBe("130/80.5 mmHg, pulse 76");
    expect(bandText(WAITING)).toBe("");
    expect(bandText(PULSE_ONLY)).toBe("pulse 76");
  });

  it("shows a cuff pressure or a difference only when it has both numbers", () => {
    const none = {
      reference_systolic: null,
      reference_diastolic: null,
      reference_heart_rate: null,
    };
    expect(cuffText({ ...none, reference_systolic: 128 })).toBe("");
    expect(cuffText({ ...none, reference_diastolic: 82 })).toBe("");
    const bandNone = {
      band_systolic: null,
      band_diastolic: null,
      band_heart_rate: null,
    };
    expect(bandText({ ...bandNone, band_systolic: "130.00" })).toBe("");
    expect(bandText({ ...bandNone, band_diastolic: "80.00" })).toBe("");
    const diffNone = {
      diff_systolic: null,
      diff_diastolic: null,
      diff_heart_rate: null,
    };
    expect(differenceText({ ...diffNone, diff_systolic: "2.00" })).toBe("");
    expect(differenceText({ ...diffNone, diff_diastolic: "-1.00" })).toBe("");
  });

  it("rounds the band's values and the differences to one decimal", () => {
    expect(
      bandText({
        band_systolic: "130.26",
        band_diastolic: "80.54",
        band_heart_rate: "76.04",
      })
    ).toBe("130.3/80.5 mmHg, pulse 76");
    expect(
      differenceText({
        diff_systolic: "1.26",
        diff_diastolic: "-1.24",
        diff_heart_rate: "2.04",
      })
    ).toBe("+1.3 / -1.2 mmHg, pulse +2");
    // A difference that rounds to nothing is shown as 0, with no sign.
    expect(
      differenceText({
        diff_systolic: "0.04",
        diff_diastolic: "-0.04",
        diff_heart_rate: "0.00",
      })
    ).toBe("0 / 0 mmHg, pulse 0");
  });

  it("gives the differences with their signs: band minus cuff", () => {
    expect(differenceText(MATCHED)).toBe("+2 / -1.5 mmHg, pulse -2");
    expect(
      differenceText({
        diff_systolic: "0.00",
        diff_diastolic: "0.00",
        diff_heart_rate: "0.00",
      })
    ).toBe("0 / 0 mmHg, pulse 0");
    expect(differenceText(WAITING)).toBe("");
    expect(differenceText(PULSE_ONLY)).toBe("pulse -2");
  });

  it("says how far apart the band and the cuff measured", () => {
    expect(gapText(null)).toBe("");
    expect(gapText(0)).toBe("measured at the same moment");
    expect(gapText(1)).toBe("band measured 1 second after the cuff");
    expect(gapText(45)).toBe("band measured 45 seconds after the cuff");
    expect(gapText(-45)).toBe("band measured 45 seconds before the cuff");
    expect(gapText(119)).toBe("band measured 119 seconds after the cuff");
    expect(gapText(120)).toBe("band measured 2 minutes after the cuff");
    expect(gapText(-300)).toBe("band measured 5 minutes before the cuff");
    // Minutes are rounded, not cut off: two and a half minutes is three.
    expect(gapText(150)).toBe("band measured 3 minutes after the cuff");
    expect(gapText(-149)).toBe("band measured 2 minutes before the cuff");
  });
});
