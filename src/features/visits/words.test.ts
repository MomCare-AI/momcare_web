import { describe, expect, it } from "vitest";

import { LOCKED_VISIT, VISIT, ZONE } from "./testing/visits";
import {
  buildCorrection,
  buildVisitInput,
  canCorrect,
  decimalText,
  emptyForm,
  formFromVisit,
  formProblem,
} from "./words";

const blank = () => emptyForm("2026-12-08T09:00");

describe("decimalText", () => {
  it("drops a trailing zero and never turns a missing number into 0", () => {
    expect(decimalText("68.50", "kg")).toBe("68.5 kg");
    expect(decimalText("28.0", "cm")).toBe("28 cm");
    expect(decimalText(null, "kg")).toBe("—");
    expect(decimalText("", "kg")).toBe("—");
    expect(decimalText(undefined)).toBe("—");
  });
});

describe("formProblem", () => {
  it("accepts an empty form: every measurement is optional", () => {
    expect(formProblem(blank(), { correcting: false })).toBeNull();
  });

  it("holds the vitals back only when recording, not when correcting", () => {
    const f = { ...blank(), systolic: "120" };
    expect(formProblem(f, { correcting: false })).toMatch(
      /both the top and the bottom/
    );
    expect(formProblem(f, { correcting: true })).toBeNull();
  });

  it("checks each body measurement against the widest range the server accepts", () => {
    expect(
      formProblem({ ...blank(), weight: "29.9" }, { correcting: true })
    ).toMatch(/between 30 and 200/);
    expect(
      formProblem({ ...blank(), weight: "200" }, { correcting: true })
    ).toBeNull();
    expect(
      formProblem({ ...blank(), fundalHeight: "4" }, { correcting: true })
    ).toMatch(/between 5 and 50/);
    expect(
      formProblem({ ...blank(), fetalHeartRate: "221" }, { correcting: true })
    ).toMatch(/between 50 and 220/);
    expect(
      formProblem({ ...blank(), fetalHeartRate: "140.5" }, { correcting: true })
    ).toMatch(/whole number/);
  });

  it("refuses a heart rate together with 'not heard', and a contact outside 1 to 8", () => {
    expect(
      formProblem(
        { ...blank(), fetalHeartRate: "140", fetalHeartNotHeard: true },
        { correcting: true }
      )
    ).toMatch(/cannot also be 'not heard'/);
    expect(
      formProblem({ ...blank(), contact: "9" }, { correcting: true })
    ).toMatch(/1 to 8/);
    expect(
      formProblem({ ...blank(), contact: "8" }, { correcting: true })
    ).toBeNull();
  });
});

describe("buildVisitInput", () => {
  it("sends nothing but the time for an empty form, never a 0 for a box left blank", () => {
    expect(buildVisitInput(blank(), ZONE)).toEqual({
      visited_at: "2026-12-08T04:00:00.000Z",
    });
  });

  it("puts the vitals together and names the contact only when one was chosen", () => {
    const f = {
      ...blank(),
      systolic: "120",
      diastolic: "80",
      heartRate: "76",
      contact: "4",
    };
    expect(buildVisitInput(f, ZONE)).toEqual({
      visited_at: "2026-12-08T04:00:00.000Z",
      contact_number: 4,
      vitals: { systolic_bp: 120, diastolic_bp: 80, heart_rate: 76 },
    });
  });

  it("leaves the blood-sugar timing out when there is no blood sugar", () => {
    const f = { ...blank(), glucoseContext: "fasting" };
    expect(buildVisitInput(f, ZONE).vitals).toBeUndefined();
  });

  it("drops a checklist item that was left at 'not recorded'", () => {
    const f = {
      ...blank(),
      checklist: { hb_test: "done" as const, tobacco_enquiry: "" as const },
    };
    expect(buildVisitInput(f, ZONE).checklist).toEqual({ hb_test: "done" });
  });
});

describe("buildCorrection", () => {
  const same = () => formFromVisit(VISIT, "2026-12-01T10:30");

  it("is empty when nothing changed, so nothing is sent", () => {
    expect(buildCorrection(same(), VISIT)).toEqual({});
  });

  it("compares numbers, not text: 68.50 typed over '68.5' is not a change", () => {
    expect(buildCorrection({ ...same(), weight: "68.50" }, VISIT)).toEqual({});
    expect(buildCorrection({ ...same(), weight: "67" }, VISIT)).toEqual({
      weight_kg: 67,
    });
  });

  it("clears a measurement with null, and never sends the time or the vitals", () => {
    const c = buildCorrection(
      { ...same(), weight: "", visitedAt: "2030-01-01T00:00", systolic: "200" },
      VISIT
    );
    expect(c).toEqual({ weight_kg: null });
  });

  it("sends the whole checklist when one answer changed", () => {
    expect(
      buildCorrection(
        { ...same(), checklist: { ifa_supplementation: "not_done" } },
        VISIT
      )
    ).toEqual({
      checklist: { ifa_supplementation: "not_done" },
    });
  });
});

describe("canCorrect", () => {
  it("needs a clinician, an editable visit and a deadline still ahead", () => {
    const now = Date.parse("2026-12-01T06:00:00Z");
    expect(canCorrect(VISIT, true, now)).toBe(true);
    expect(canCorrect(VISIT, false, now)).toBe(false);
    expect(canCorrect(LOCKED_VISIT, true, now)).toBe(false);
    // The server says editable, but its own deadline has passed since the page loaded.
    expect(
      canCorrect(
        { ...VISIT, editable_until: "2026-12-01T05:59:00Z" },
        true,
        now
      )
    ).toBe(false);
  });
});
