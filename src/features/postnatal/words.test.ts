import { describe, expect, it } from "vitest";

import { ApiError } from "@/core/api/request";

import { BIRTH, BIRTH_LOCKED, PNC_VISIT } from "./testing/postnatal";
import {
  NOTES_MAX,
  afterBirth,
  babyName,
  birthProblem,
  bornAlive,
  buildBirthInput,
  buildDischargeInput,
  buildPncCorrection,
  buildPncInput,
  canCorrectBirth,
  canCorrectVisit,
  dischargeProblem,
  emptyBaby,
  emptyBirthForm,
  emptyCheck,
  emptyDischarge,
  emptyPncForm,
  isLiveAlertsRefusal,
  nextContactText,
  pncFormFrom,
  pncProblem,
  birthFormFrom,
  type BirthForm,
  type PncForm,
} from "./words";
import { SCHEDULE } from "./testing/postnatal";

const ZONE = "Asia/Karachi";
// 2026-12-08 12:00 on the hospital's clock = 07:00 UTC.
const NOW = Date.parse("2026-12-08T07:00:00Z");

const filled = (over: Partial<BirthForm> = {}): BirthForm => ({
  ...emptyBirthForm("2026-12-08T10:00"),
  place: "home",
  mode: "spontaneous_vaginal",
  babies: [{ ...emptyBaby(1), outcome: "live_birth" }],
  ...over,
});

describe("bornAlive", () => {
  it("is true for a live birth and for an early neonatal death, never for a stillbirth or no answer", () => {
    expect(bornAlive("live_birth")).toBe(true);
    expect(bornAlive("early_neonatal_death")).toBe(true);
    expect(bornAlive("fresh_stillbirth")).toBe(false);
    expect(bornAlive("macerated_stillbirth")).toBe(false);
    expect(bornAlive("")).toBe(false);
  });
});

describe("babyName", () => {
  it("numbers babies only when there is more than one", () => {
    expect(babyName({ order: 1 }, 1)).toBe("Baby");
    expect(babyName({ order: 2 }, 2)).toBe("Baby 2");
  });
});

describe("afterBirth", () => {
  it("counts hours in the first day and days after", () => {
    expect(afterBirth(null)).toBe("");
    expect(afterBirth({ hours_after_birth: 1, postnatal_day: 0 })).toBe(
      "1 hour after the birth"
    );
    expect(afterBirth({ hours_after_birth: 23, postnatal_day: 0 })).toBe(
      "23 hours after the birth"
    );
    expect(afterBirth({ hours_after_birth: 24, postnatal_day: 1 })).toBe(
      "day 1 after the birth"
    );
  });
});

describe("the correction windows", () => {
  it("needs the right to write, the server's flag and a time that has not passed", () => {
    expect(canCorrectBirth(BIRTH, true, NOW)).toBe(true);
    expect(canCorrectBirth(BIRTH, false, NOW)).toBe(false);
    expect(canCorrectBirth(BIRTH_LOCKED, true, NOW)).toBe(false);
    expect(
      canCorrectBirth(
        { ...BIRTH, editable_until: "2026-12-08T06:59:59Z" },
        true,
        NOW
      )
    ).toBe(false);
    expect(canCorrectBirth({ ...BIRTH, is_editable: false }, true, NOW)).toBe(
      false
    );
    expect(canCorrectVisit(PNC_VISIT, true, NOW)).toBe(true);
    expect(canCorrectVisit(PNC_VISIT, false, NOW)).toBe(false);
    expect(
      canCorrectVisit(
        { ...PNC_VISIT, editable_until: "2026-12-08T06:59:59Z" },
        true,
        NOW
      )
    ).toBe(false);
    expect(
      canCorrectVisit({ ...PNC_VISIT, is_editable: false }, true, NOW)
    ).toBe(false);
  });
});

describe("nextContactText", () => {
  it("names the next contact, or nothing when none is left", () => {
    expect(nextContactText(SCHEDULE)).toBe(
      "Next: contact 2, 48 to 72 hours after the birth"
    );
    expect(nextContactText({ ...SCHEDULE, next_contact: null })).toBeNull();
  });
});

describe("birthProblem", () => {
  it("accepts a complete form", () => {
    expect(birthProblem(filled(), ZONE, NOW)).toBeNull();
  });

  it("needs a time, a place and a way of birth, in that order", () => {
    expect(birthProblem(filled({ deliveredAt: "" }), ZONE, NOW)).toBe(
      "Say when the baby was born."
    );
    expect(birthProblem(filled({ place: "" }), ZONE, NOW)).toBe(
      "Say where she gave birth."
    );
    expect(birthProblem(filled({ mode: "" }), ZONE, NOW)).toBe(
      "Say how she gave birth."
    );
  });

  it("refuses a birth more than five minutes in the future, on the hospital's clock", () => {
    // NOW is 12:00 on the hospital's clock.
    expect(
      birthProblem(filled({ deliveredAt: "2026-12-08T12:05" }), ZONE, NOW)
    ).toBeNull();
    expect(
      birthProblem(filled({ deliveredAt: "2026-12-08T12:06" }), ZONE, NOW)
    ).toBe("The birth cannot be in the future.");
  });

  it("holds the blood loss to whole numbers from 0 to 5000", () => {
    expect(birthProblem(filled({ bloodLoss: "" }), ZONE, NOW)).toBeNull();
    expect(birthProblem(filled({ bloodLoss: "0" }), ZONE, NOW)).toBeNull();
    expect(birthProblem(filled({ bloodLoss: "5000" }), ZONE, NOW)).toBeNull();
    expect(birthProblem(filled({ bloodLoss: "5001" }), ZONE, NOW)).toBe(
      "Estimated blood loss must be between 0 and 5000."
    );
    expect(birthProblem(filled({ bloodLoss: "-1" }), ZONE, NOW)).toBe(
      "Estimated blood loss must be a whole number."
    );
    expect(birthProblem(filled({ bloodLoss: "1.5" }), ZONE, NOW)).toBe(
      "Estimated blood loss must be a whole number."
    );
    expect(birthProblem(filled({ bloodLoss: "abc" }), ZONE, NOW)).toBe(
      "Estimated blood loss must be a whole number."
    );
  });

  it("needs the other complication described, and only then", () => {
    expect(
      birthProblem(
        filled({ complications: ["other"], complicationsOther: "  " }),
        ZONE,
        NOW
      )
    ).toBe("Describe the other complication.");
    expect(
      birthProblem(
        filled({ complications: ["other"], complicationsOther: "Inversion" }),
        ZONE,
        NOW
      )
    ).toBeNull();
    expect(
      birthProblem(
        filled({ complications: ["pph"], complicationsOther: "" }),
        ZONE,
        NOW
      )
    ).toBeNull();
  });

  it("limits the notes to 2000 characters", () => {
    expect(
      birthProblem(filled({ notes: "x".repeat(NOTES_MAX) }), ZONE, NOW)
    ).toBeNull();
    expect(
      birthProblem(filled({ notes: "x".repeat(NOTES_MAX + 1) }), ZONE, NOW)
    ).toBe("The notes are at most 2000 characters.");
  });

  it("needs between one and six babies", () => {
    expect(birthProblem(filled({ babies: [] }), ZONE, NOW)).toBe(
      "Record at least one baby."
    );
    const six = Array.from({ length: 6 }, (_, i) => ({
      ...emptyBaby(i + 1),
      outcome: "live_birth" as const,
    }));
    expect(birthProblem(filled({ babies: six }), ZONE, NOW)).toBeNull();
    expect(
      birthProblem(
        filled({
          babies: [...six, { ...emptyBaby(7), outcome: "live_birth" }],
        }),
        ZONE,
        NOW
      )
    ).toBe("At most 6 babies.");
  });

  it("makes every baby say whether she was born alive, naming the baby only when there are several", () => {
    expect(birthProblem(filled({ babies: [emptyBaby(1)] }), ZONE, NOW)).toBe(
      "The baby: say whether the baby was born alive."
    );
    expect(
      birthProblem(
        filled({
          babies: [{ ...emptyBaby(1), outcome: "live_birth" }, emptyBaby(2)],
        }),
        ZONE,
        NOW
      )
    ).toBe("Baby 2: say whether the baby was born alive.");
  });

  it("holds a baby's weight to 300 to 6500 g and the Apgar scores to 0 to 10", () => {
    const baby = (over: object) =>
      filled({ babies: [{ ...emptyBaby(1), outcome: "live_birth", ...over }] });
    expect(birthProblem(baby({ weight: "300" }), ZONE, NOW)).toBeNull();
    expect(birthProblem(baby({ weight: "6500" }), ZONE, NOW)).toBeNull();
    expect(birthProblem(baby({ weight: "299" }), ZONE, NOW)).toBe(
      "The baby's birth weight must be between 300 and 6500."
    );
    expect(birthProblem(baby({ weight: "6501" }), ZONE, NOW)).toBe(
      "The baby's birth weight must be between 300 and 6500."
    );
    expect(birthProblem(baby({ weight: "2.5" }), ZONE, NOW)).toBe(
      "The baby's birth weight must be a whole number."
    );
    expect(
      birthProblem(baby({ apgar1: "0", apgar5: "10" }), ZONE, NOW)
    ).toBeNull();
    expect(birthProblem(baby({ apgar1: "11" }), ZONE, NOW)).toBe(
      "The baby: Apgar at 1 minute must be between 0 and 10."
    );
    expect(birthProblem(baby({ apgar5: "11" }), ZONE, NOW)).toBe(
      "The baby: Apgar at 5 minutes must be between 0 and 10."
    );
    expect(
      birthProblem(baby({ notes: "x".repeat(NOTES_MAX + 1) }), ZONE, NOW)
    ).toBe("The baby: the notes are at most 2000 characters.");
  });
});

describe("buildBirthInput", () => {
  it("sends the whole record with the time as UTC", () => {
    const body = buildBirthInput(
      filled({ bloodLoss: "650", notes: "  note  " }),
      ZONE
    );
    expect(body).toMatchObject({
      delivered_at: "2026-12-08T05:00:00.000Z",
      place: "home",
      facility_name: "",
      mode: "spontaneous_vaginal",
      estimated_blood_loss_ml: 650,
      complications: [],
      complications_other: "",
      attended_by: "unknown",
      notes: "note",
    });
  });

  it("sends no blood loss as null, never as zero, and a zero as zero", () => {
    expect(
      buildBirthInput(filled({ bloodLoss: "" }), ZONE).estimated_blood_loss_ml
    ).toBeNull();
    expect(
      buildBirthInput(filled({ bloodLoss: "  " }), ZONE).estimated_blood_loss_ml
    ).toBeNull();
    expect(
      buildBirthInput(filled({ bloodLoss: "0" }), ZONE).estimated_blood_loss_ml
    ).toBe(0);
  });

  it("sends a facility name only for another facility", () => {
    expect(
      buildBirthInput(
        filled({ place: "other_facility", facility: " City " }),
        ZONE
      ).facility_name
    ).toBe("City");
    expect(
      buildBirthInput(filled({ place: "home", facility: "City" }), ZONE)
        .facility_name
    ).toBe("");
  });

  it("sends the description only while 'other' is ticked", () => {
    expect(
      buildBirthInput(
        filled({ complications: ["other"], complicationsOther: " x " }),
        ZONE
      ).complications_other
    ).toBe("x");
    expect(
      buildBirthInput(
        filled({ complications: ["pph"], complicationsOther: "left behind" }),
        ZONE
      ).complications_other
    ).toBe("");
  });

  it("sends feeding and doses only for a baby born alive, and only the doses answered", () => {
    const live = {
      ...emptyBaby(1),
      outcome: "live_birth" as const,
      breastfed: "yes" as const,
      doses: { bcg: "given" as const, vitamin_k: "" as const },
    };
    const dead = { ...live, order: 2, outcome: "fresh_stillbirth" as const };
    const babies = buildBirthInput(
      filled({ babies: [live, dead] }),
      ZONE
    ).newborns;
    expect(babies[0]).toMatchObject({ breastfed_within_1h: "yes" });
    // Exactly the answered one: an unanswered dose must not travel as a blank.
    expect(babies[0].birth_doses).toEqual({ bcg: "given" });
    expect(babies[1]).not.toHaveProperty("breastfed_within_1h");
    expect(babies[1]).not.toHaveProperty("birth_doses");
  });

  it("sends a blank weight and scores as null, and trims the baby's notes", () => {
    const [b] = buildBirthInput(
      filled({
        babies: [{ ...emptyBaby(1), outcome: "live_birth", notes: " n " }],
      }),
      ZONE
    ).newborns;
    expect(b).toMatchObject({
      birth_weight_g: null,
      apgar_1: null,
      apgar_5: null,
      notes: "n",
      order: 1,
    });
  });

  it("round-trips a saved record without changing it", () => {
    const form = birthFormFrom(BIRTH, ZONE);
    expect(birthProblem(form, ZONE, NOW)).toBeNull();
    const body = buildBirthInput(form, ZONE);
    expect(body.delivered_at).toBe("2026-12-05T05:30:00.000Z");
    expect(body.estimated_blood_loss_ml).toBe(650);
    expect(body.complications).toEqual(["pph", "other"]);
    expect(body.newborns[0]).toMatchObject({
      order: 1,
      outcome: "live_birth",
      birth_weight_g: 2300,
      sex: "female",
    });
  });
});

const pnc = (over: Partial<PncForm> = {}): PncForm => ({
  ...emptyPncForm("2026-12-07T13:00"),
  ...over,
});

describe("pncProblem", () => {
  it("accepts an empty visit", () => {
    expect(pncProblem(pnc(), { correcting: false })).toBeNull();
  });

  it("checks the vitals only on a new visit", () => {
    expect(pncProblem(pnc({ systolic: "150" }), { correcting: false })).toMatch(
      /both the top and the bottom/
    );
    expect(
      pncProblem(pnc({ systolic: "150" }), { correcting: true })
    ).toBeNull();
  });

  it("holds her weight to 30 to 200 kg", () => {
    expect(pncProblem(pnc({ weight: "30" }), { correcting: false })).toBeNull();
    expect(
      pncProblem(pnc({ weight: "200" }), { correcting: false })
    ).toBeNull();
    expect(pncProblem(pnc({ weight: "29.9" }), { correcting: false })).toMatch(
      /between 30 and 200/
    );
    expect(pncProblem(pnc({ weight: "201" }), { correcting: false })).toMatch(
      /between 30 and 200/
    );
    expect(pncProblem(pnc({ weight: "abc" }), { correcting: false })).toMatch(
      /must be a number/
    );
  });

  it("holds the contact to 1 to 4", () => {
    for (const ok of ["", "1", "4"])
      expect(
        pncProblem(pnc({ contact: ok }), { correcting: false })
      ).toBeNull();
    for (const bad of ["0", "5", "2.5", "x"])
      expect(pncProblem(pnc({ contact: bad }), { correcting: false })).toBe(
        "The contact number is 1 to 4."
      );
  });

  it("will not take a method she chose without the counselling", () => {
    expect(
      pncProblem(pnc({ fpMethod: "implant", fpDone: false }), {
        correcting: false,
      })
    ).toBe("Record the method she chose together with the counselling.");
    expect(
      pncProblem(pnc({ fpMethod: "implant", fpDone: true }), {
        correcting: false,
      })
    ).toBeNull();
    expect(pncProblem(pnc({ fpDone: true }), { correcting: false })).toBeNull();
  });

  it("checks only the babies examined: weight 300 to 8000, and a sign found means the signs were checked", () => {
    const check = (over: object) =>
      pnc({ checks: { nb1: { ...emptyCheck(), included: true, ...over } } });
    expect(
      pncProblem(check({ weight: "300" }), { correcting: false })
    ).toBeNull();
    expect(
      pncProblem(check({ weight: "8000" }), { correcting: false })
    ).toBeNull();
    expect(pncProblem(check({ weight: "299" }), { correcting: false })).toBe(
      "The baby's weight must be between 300 and 8000."
    );
    expect(pncProblem(check({ weight: "8001" }), { correcting: false })).toBe(
      "The baby's weight must be between 300 and 8000."
    );
    expect(
      pncProblem(check({ signsFound: ["x"], signsChecked: false }), {
        correcting: false,
      })
    ).toBe("A sign was found, so the signs were checked.");
    expect(
      pncProblem(check({ signsFound: ["x"], signsChecked: true }), {
        correcting: false,
      })
    ).toBeNull();
    expect(
      pncProblem(pnc({ checks: { nb1: { ...emptyCheck(), weight: "5" } } }), {
        correcting: false,
      })
    ).toBeNull();
  });

  it("limits the notes to 2000 characters", () => {
    expect(
      pncProblem(pnc({ notes: "x".repeat(NOTES_MAX) }), { correcting: false })
    ).toBeNull();
    expect(
      pncProblem(pnc({ notes: "x".repeat(NOTES_MAX + 1) }), {
        correcting: false,
      })
    ).toBe("The notes are at most 2000 characters.");
  });
});

describe("buildPncInput", () => {
  it("is just the kind and the time when nothing else was filled in", () => {
    expect(buildPncInput(pnc(), ZONE)).toEqual({
      kind: "pnc",
      visited_at: "2026-12-07T08:00:00.000Z",
    });
  });

  it("leaves a blank finding out and sends a chosen one", () => {
    const body = buildPncInput(
      pnc({
        uterus: "soft_or_tender",
        mood: "concern",
        contact: "2",
        weight: "61.5",
      }),
      ZONE
    );
    expect(body).toMatchObject({
      uterus: "soft_or_tender",
      mood: "concern",
      contact_number: 2,
      weight_kg: 61.5,
    });
    for (const k of [
      "lochia",
      "perineum",
      "breasts",
      "breastfeeding",
      "newborn_checks",
      "fp_counselling_done",
    ])
      expect(body).not.toHaveProperty(k);
  });

  it("sends a method only together with the counselling", () => {
    expect(
      buildPncInput(pnc({ fpDone: true, fpMethod: "implant" }), ZONE)
    ).toMatchObject({
      fp_counselling_done: true,
      fp_method_chosen: "implant",
    });
    const leftBehind = buildPncInput(
      pnc({ fpDone: false, fpMethod: "implant" }),
      ZONE
    );
    expect(leftBehind).not.toHaveProperty("fp_counselling_done");
    expect(leftBehind).not.toHaveProperty("fp_method_chosen");
  });

  it("sends only the babies examined", () => {
    const body = buildPncInput(
      pnc({
        checks: {
          nb1: {
            ...emptyCheck(),
            included: true,
            weight: "2400",
            feeding: "well",
            signsChecked: true,
          },
          nb2: { ...emptyCheck(), included: false, weight: "999" },
        },
      }),
      ZONE
    );
    expect(body.newborn_checks).toEqual([
      {
        newborn: "nb1",
        weight_g: 2400,
        feeding: "well",
        cord: "not_checked",
        jaundice: "not_checked",
        danger_signs_checked: true,
        danger_signs_found: [],
      },
    ]);
  });

  it("trims the notes and drops blank ones", () => {
    expect(buildPncInput(pnc({ notes: " n " }), ZONE).notes).toBe("n");
    expect(buildPncInput(pnc({ notes: "   " }), ZONE)).not.toHaveProperty(
      "notes"
    );
  });
});

describe("buildPncCorrection", () => {
  const form = () => pncFormFrom(PNC_VISIT, "2026-12-07T13:00");

  it("is empty when nothing changed", () => {
    expect(buildPncCorrection(form(), PNC_VISIT)).toEqual({});
  });

  it("sends only the field that changed", () => {
    expect(
      buildPncCorrection({ ...form(), lochia: "normal" }, PNC_VISIT)
    ).toEqual({ lochia: "normal" });
    expect(
      buildPncCorrection({ ...form(), notes: "  New.  " }, PNC_VISIT)
    ).toEqual({ notes: "New." });
  });

  it("sends a cleared finding as a blank, and a cleared weight or contact as null", () => {
    expect(buildPncCorrection({ ...form(), uterus: "" }, PNC_VISIT)).toEqual({
      uterus: "",
    });
    expect(buildPncCorrection({ ...form(), weight: "" }, PNC_VISIT)).toEqual({
      weight_kg: null,
    });
    expect(buildPncCorrection({ ...form(), contact: "" }, PNC_VISIT)).toEqual({
      contact_number: null,
    });
  });

  it("compares the weight as a number, so '61.50' is not a change", () => {
    expect(
      buildPncCorrection({ ...form(), weight: "61.50" }, PNC_VISIT)
    ).toEqual({});
    expect(buildPncCorrection({ ...form(), weight: "62" }, PNC_VISIT)).toEqual({
      weight_kg: 62,
    });
  });

  it("compares the weight as a number whichever way the server wrote it", () => {
    // The server writes a decimal with its own trailing zeros: "61.50" and "61.5" are the same weight.
    const visit = { ...PNC_VISIT, weight_kg: "61.50" };
    expect(buildPncCorrection({ ...form(), weight: "61.5" }, visit)).toEqual(
      {}
    );
    expect(buildPncCorrection({ ...form(), weight: "61.50" }, visit)).toEqual(
      {}
    );
    expect(buildPncCorrection({ ...form(), weight: "61.6" }, visit)).toEqual({
      weight_kg: 61.6,
    });
  });

  it("drops the method when the counselling is switched off", () => {
    expect(
      buildPncCorrection(
        { ...form(), fpDone: false, fpMethod: "implant" },
        PNC_VISIT
      )
    ).toEqual({
      fp_counselling_done: false,
      fp_method_chosen: "",
    });
    expect(
      buildPncCorrection({ ...form(), fpMethod: "injectable" }, PNC_VISIT)
    ).toEqual({
      fp_method_chosen: "injectable",
    });
  });

  it("sends the whole list of checks when one baby's check changed, and not otherwise", () => {
    const f = form();
    const changed = {
      ...f,
      checks: { nb1: { ...f.checks.nb1, cord: "clean_dry" as const } },
    };
    const out = buildPncCorrection(changed, PNC_VISIT);
    expect(out.newborn_checks).toHaveLength(1);
    expect(out.newborn_checks?.[0]).toMatchObject({
      newborn: "nb1",
      cord: "clean_dry",
      weight_g: 2350,
    });
    expect(
      buildPncCorrection(
        { ...f, checks: { nb1: { ...f.checks.nb1, signsFound: [] } } },
        PNC_VISIT
      )
    ).toHaveProperty("newborn_checks");
    expect(buildPncCorrection(f, PNC_VISIT)).not.toHaveProperty(
      "newborn_checks"
    );
  });

  it("can clear every check by leaving the baby out", () => {
    expect(buildPncCorrection({ ...form(), checks: {} }, PNC_VISIT)).toEqual({
      newborn_checks: [],
    });
  });
});

describe("discharge", () => {
  const today = "2026-12-08";

  it("starts as 'delivered' when a birth is recorded and blank otherwise", () => {
    expect(emptyDischarge(true).status).toBe("delivered");
    expect(emptyDischarge(false).status).toBe("");
  });

  it("needs a reason and an outcome", () => {
    expect(dischargeProblem({ ...emptyDischarge(true) }, true, today)).toBe(
      "Choose why her care is ending."
    );
    expect(
      dischargeProblem(
        { ...emptyDischarge(false), reason: "other" },
        false,
        today
      )
    ).toBe("Say how the pregnancy ended.");
  });

  it("allows only delivered or stillbirth once a birth is recorded", () => {
    const f = { ...emptyDischarge(true), reason: "other" as const };
    expect(
      dischargeProblem({ ...f, status: "stillbirth" }, true, today)
    ).toBeNull();
    expect(dischargeProblem({ ...f, status: "miscarriage" }, true, today)).toBe(
      "A birth is recorded, so the pregnancy ended as delivered or stillbirth."
    );
  });

  it("refuses a future end date only when no birth sets one", () => {
    const f = {
      ...emptyDischarge(false),
      status: "miscarriage" as const,
      reason: "pregnancy_loss" as const,
    };
    expect(
      dischargeProblem({ ...f, outcomeDate: "2026-12-08" }, false, today)
    ).toBeNull();
    expect(
      dischargeProblem({ ...f, outcomeDate: "2026-12-09" }, false, today)
    ).toBe("The outcome date cannot be in the future.");
    expect(
      dischargeProblem(
        { ...f, status: "delivered", outcomeDate: "2099-01-01" },
        true,
        today
      )
    ).toBeNull();
  });

  it("limits the follow-up plan to 2000 characters", () => {
    const f = { ...emptyDischarge(true), reason: "other" as const };
    expect(
      dischargeProblem({ ...f, followUp: "x".repeat(NOTES_MAX) }, true, today)
    ).toBeNull();
    expect(
      dischargeProblem(
        { ...f, followUp: "x".repeat(NOTES_MAX + 1) },
        true,
        today
      )
    ).toBe("The follow-up plan is at most 2000 characters.");
  });

  it("sends the date only without a birth, and the plan only when written", () => {
    const f = {
      status: "miscarriage" as const,
      reason: "pregnancy_loss" as const,
      outcomeDate: "2026-12-01",
      followUp: "  ",
    };
    expect(buildDischargeInput(f, false)).toEqual({
      status: "miscarriage",
      reason: "pregnancy_loss",
      outcome_date: "2026-12-01",
    });
    expect(
      buildDischargeInput(
        { ...f, status: "delivered", followUp: " Call. " },
        true
      )
    ).toEqual({
      status: "delivered",
      reason: "pregnancy_loss",
      follow_up: "Call.",
    });
  });

  it("knows the live-alerts refusal by its code and nothing else", () => {
    expect(isLiveAlertsRefusal(new ApiError("x", 409, "live_alerts"))).toBe(
      true
    );
    expect(isLiveAlertsRefusal(new ApiError("x", 409, "episode_ended"))).toBe(
      false
    );
    expect(isLiveAlertsRefusal(new Error("live_alerts"))).toBe(false);
    expect(isLiveAlertsRefusal(null)).toBe(false);
  });
});
