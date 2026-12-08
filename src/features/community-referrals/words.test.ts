import { describe, expect, it } from "vitest";

import { ApiError } from "@/core/api/request";

import { CHOICES, detail } from "./testing/referrals";
import {
  OUTCOMES,
  REASON_LABEL,
  areaText,
  buildOutcome,
  isFeatureOff,
  isOpen,
  monthText,
  needsReason,
  outcomeProblem,
  outcomesFor,
  reasonLabel,
  screeningLines,
} from "./words";

describe("which referrals are still open", () => {
  it("counts sent, received and contacted as open and nothing else", () => {
    expect(
      ["sent", "received", "contacted"].every((s) => isOpen(s as never))
    ).toBe(true);
    expect(
      [
        "enrolled",
        "not_enrolled",
        "did_not_attend",
        "closed",
        "cancelled",
      ].some((s) => isOpen(s as never))
    ).toBe(false);
  });
});

describe("the answers a hospital can give", () => {
  const values = (s: Parameters<typeof outcomesFor>[0]) =>
    outcomesFor(s).map((o) => o.value);

  it("offers all four before it has been contacted", () => {
    expect(values("sent")).toEqual([
      "contacted",
      "not_enrolled",
      "did_not_attend",
      "closed",
    ]);
    expect(values("received")).toEqual([
      "contacted",
      "not_enrolled",
      "did_not_attend",
      "closed",
    ]);
  });

  it("stops offering 'we contacted her' once it already was", () => {
    expect(values("contacted")).toEqual([
      "not_enrolled",
      "did_not_attend",
      "closed",
    ]);
  });

  it("offers nothing on a referral that is finished", () => {
    for (const s of [
      "enrolled",
      "not_enrolled",
      "did_not_attend",
      "closed",
      "cancelled",
    ] as const)
      expect(values(s)).toEqual([]);
  });

  it("keeps the same four outcomes the server takes", () => {
    expect(OUTCOMES.map((o) => o.value)).toEqual([
      "contacted",
      "not_enrolled",
      "did_not_attend",
      "closed",
    ]);
  });
});

describe("the reason an answer needs", () => {
  it("needs one only where the server lists reasons", () => {
    expect(needsReason(CHOICES.contacted)).toBe(false);
    expect(needsReason(CHOICES.not_enrolled)).toBe(true);
    expect(needsReason(undefined)).toBe(false);
  });

  it("asks what happened before anything else", () => {
    expect(outcomeProblem("", "", CHOICES)).toBe("Choose what happened.");
  });

  it("asks for the reason when the category has a list", () => {
    expect(outcomeProblem("not_enrolled", "", CHOICES)).toBe(
      "Choose the reason."
    );
  });

  it("refuses a reason that is not on the server's list for that category", () => {
    expect(outcomeProblem("not_enrolled", "duplicate", CHOICES)).toBe(
      "Choose one of the listed reasons."
    );
  });

  it("accepts a listed reason, and 'contacted' with none", () => {
    expect(outcomeProblem("not_enrolled", "not_pregnant", CHOICES)).toBeNull();
    expect(outcomeProblem("contacted", "", CHOICES)).toBeNull();
  });

  it("does not demand a reason when the server sent no choices at all", () => {
    expect(outcomeProblem("closed", "", undefined)).toBeNull();
  });
});

describe("what is sent back", () => {
  it("sends the category and its reason", () => {
    expect(buildOutcome("did_not_attend", "could_not_reach", CHOICES)).toEqual({
      outcome: "did_not_attend",
      reason: "could_not_reach",
    });
  });

  it("sends no reason key for 'contacted', even if one is left over", () => {
    expect(buildOutcome("contacted", "not_pregnant", CHOICES)).toEqual({
      outcome: "contacted",
    });
  });

  it("sends no reason key when none was chosen", () => {
    expect(buildOutcome("closed", "", CHOICES)).toEqual({ outcome: "closed" });
  });
});

describe("words for reasons", () => {
  it("has plain words for every reason the server can send", () => {
    for (const list of Object.values(CHOICES))
      for (const code of list) expect(REASON_LABEL[code]).toBeTruthy();
  });

  it("shows an unknown code as it is, and nothing for none", () => {
    expect(reasonLabel("something_new")).toBe("something_new");
    expect(reasonLabel(null)).toBe("");
    expect(reasonLabel(undefined)).toBe("");
    expect(reasonLabel("not_pregnant")).toBe("Not pregnant");
  });
});

describe("her area and due month", () => {
  it("joins the village, district and province, leaving out what is not known", () => {
    expect(
      areaText({
        country_code: "PK",
        admin1: "Punjab",
        admin2: "Faisalabad",
        village: "Chak 12 GB",
      })
    ).toBe("Chak 12 GB, Faisalabad, Punjab");
    expect(
      areaText({
        country_code: "PK",
        admin1: "Punjab",
        admin2: null,
        village: null,
      })
    ).toBe("Punjab");
    expect(areaText(null)).toBe("");
  });

  it("writes the due month, and nothing for a value that is not a month", () => {
    expect(monthText("2027-02")).toBe("Feb 2027");
    expect(monthText("2027-12")).toBe("Dec 2027");
    expect(monthText("2027-2")).toBe("");
    expect(monthText(null)).toBe("");
  });
});

describe("what the NGO measured", () => {
  const lines = (
    values: Record<string, number | null>,
    glucose_context: string | null = null
  ) =>
    screeningLines({ ...detail().summary.screening!, values, glucose_context });

  it("writes each measured value with its unit", () => {
    expect(
      lines({
        systolic_bp: 152,
        diastolic_bp: 98,
        heart_rate: 88,
        body_temp_f: 99.1,
        hemoglobin: 9.4,
        blood_glucose: 140,
      })
    ).toEqual([
      "Blood pressure 152/98 mmHg",
      "Heart rate 88 bpm",
      "Temperature 99.1 °F",
      "Hemoglobin 9.4 g/dL",
      "Blood glucose 140 mg/dL",
    ]);
  });

  it("leaves out what was not measured", () => {
    expect(
      lines({
        systolic_bp: null,
        diastolic_bp: null,
        heart_rate: null,
        hemoglobin: 10.2,
      })
    ).toEqual(["Hemoglobin 10.2 g/dL"]);
    expect(lines({})).toEqual([]);
  });

  it("shows half a blood pressure with a dash for the missing half", () => {
    expect(lines({ systolic_bp: 150, diastolic_bp: null })).toEqual([
      "Blood pressure 150/— mmHg",
    ]);
  });

  it("keeps a measured zero", () => {
    expect(lines({ heart_rate: 0 })).toEqual(["Heart rate 0 bpm"]);
  });

  it("says when the glucose was taken", () => {
    expect(lines({ blood_glucose: 95 }, "fasting")).toEqual([
      "Blood glucose 95 mg/dL (fasting)",
    ]);
  });
});

describe("the feature-off answer", () => {
  it("recognises only the server's feature_disabled code", () => {
    expect(
      isFeatureOff(new ApiError("off", 403, "feature_disabled", {}, null))
    ).toBe(true);
    expect(
      isFeatureOff(new ApiError("no", 403, "permission_denied", {}, null))
    ).toBe(false);
    expect(isFeatureOff(new Error("off"))).toBe(false);
    expect(isFeatureOff(null)).toBe(false);
  });
});
