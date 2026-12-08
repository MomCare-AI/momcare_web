import { describe, expect, it } from "vitest";

import {
  currentValuesOf,
  patchFor,
  patchSize,
  shownValue,
  suggestionsFrom,
} from "./apply";
import { ID_READY, RECORD_READY } from "./testing/prefill";

const none = {};
const keys = (list: { key: string }[]) => list.map((s) => s.key);

describe("suggestionsFrom", () => {
  it("offers only what belongs to an ID card, in a fixed order", () => {
    expect(keys(suggestionsFrom("id_document", ID_READY.fields, none))).toEqual(
      [
        "first_name",
        "last_name",
        "date_of_birth",
        "national_id",
        "address_line1",
        "phone",
      ]
    );
  });

  it("offers nothing from an ID card that belongs to the pregnancy", () => {
    const mixed = { ...ID_READY.fields, ...RECORD_READY.fields };
    const ids = keys(suggestionsFrom("id_document", mixed, none));
    expect(ids).not.toContain("pregnancy.lmp");
    expect(ids).not.toContain("blood_group");
    expect(ids).not.toContain("first_visit_labs.hemoglobin");
  });

  it("offers a record's blood group but not an identity field", () => {
    const mixed = { ...ID_READY.fields, ...RECORD_READY.fields };
    const ids = keys(suggestionsFrom("pregnancy_record", mixed, none));
    expect(ids).toContain("blood_group");
    expect(ids).toContain("pregnancy.edd");
    expect(ids).not.toContain("first_name");
    expect(ids).not.toContain("phone");
  });

  it("orders a record's values: dates, counts, blood group, history, labs", () => {
    expect(
      keys(suggestionsFrom("pregnancy_record", RECORD_READY.fields, none))
    ).toEqual([
      "blood_group",
      "pregnancy.lmp",
      "pregnancy.edd",
      "pregnancy.edd_source",
      "pregnancy.gravida",
      "pregnancy.para",
      "first_visit_labs.hemoglobin",
      "first_visit_labs.blood_glucose",
      "first_visit_labs.glucose_context",
      "pregnancy.previous_c_section",
      "pregnancy.diabetes",
    ]);
  });

  it("ignores a key it does not know, and an empty value", () => {
    const fields = {
      first_name: { ...ID_READY.fields.first_name },
      mystery: {
        value: "x",
        confidence: 1,
        needs_attention: false,
        source_text: "",
      },
      last_name: { ...ID_READY.fields.last_name, value: "   " },
    };
    expect(keys(suggestionsFrom("id_document", fields, none))).toEqual([
      "first_name",
    ]);
  });

  it("ticks by default only a clear value that replaces nothing", () => {
    const s = Object.fromEntries(
      suggestionsFrom("id_document", ID_READY.fields, none).map((x) => [
        x.key,
        x,
      ])
    );
    expect(s.first_name.tickedByDefault).toBe(true);
    expect(s.date_of_birth.tickedByDefault).toBe(true);
    // The server asked for a close look.
    expect(s.national_id.needsAttention).toBe(true);
    expect(s.national_id.tickedByDefault).toBe(false);
    expect(s.address_line1.tickedByDefault).toBe(false);
  });

  it("does not tick a value that would replace one already typed, and says what it replaces", () => {
    const s = suggestionsFrom("id_document", ID_READY.fields, {
      first_name: "Ayesha B",
      last_name: "Khan",
    });
    const first = s.find((x) => x.key === "first_name")!;
    expect(first.replaces).toBe("Ayesha B");
    expect(first.tickedByDefault).toBe(false);
    expect(first.same).toBe(false);
  });

  it("marks a value the form already holds as the same, never to be ticked", () => {
    const s = suggestionsFrom("id_document", ID_READY.fields, {
      last_name: " Khan ",
    });
    const last = s.find((x) => x.key === "last_name")!;
    expect(last.same).toBe(true);
    expect(last.replaces).toBeNull();
    expect(last.tickedByDefault).toBe(false);
  });

  it("shows dates, yes and no, and lab units in words", () => {
    const s = Object.fromEntries(
      suggestionsFrom("pregnancy_record", RECORD_READY.fields, none).map(
        (x) => [x.key, x.shown]
      )
    );
    expect(s["pregnancy.lmp"]).toMatch(/^1 Sep(t)? 2026$/);
    expect(s["pregnancy.edd"]).toBe("8 Jun 2027");
    expect(s["pregnancy.edd_source"]).toBe("Ultrasound");
    expect(s["pregnancy.previous_c_section"]).toBe("Yes");
    expect(s["pregnancy.diabetes"]).toBe("No");
    expect(s["first_visit_labs.hemoglobin"]).toBe("10.8 g/dL");
    expect(s["first_visit_labs.blood_glucose"]).toBe("92 mg/dL");
    expect(s["first_visit_labs.glucose_context"]).toBe("Fasting");
    expect(s["pregnancy.gravida"]).toBe("3");
  });

  it("carries the server's note and the text it was read from", () => {
    const g = suggestionsFrom(
      "pregnancy_record",
      RECORD_READY.fields,
      none
    ).find((x) => x.key === "first_visit_labs.blood_glucose")!;
    expect(g.note).toBe("converted from mmol/L");
    expect(g.sourceText).toBe("Glucose 5.1 mmol/L");
    expect(g.needsAttention).toBe(true);
  });
});

describe("shownValue", () => {
  it("leaves other text as it is and a broken date as it came", () => {
    expect(shownValue("first_name", "Ayesha")).toBe("Ayesha");
    expect(shownValue("date_of_birth", "soon")).toBe("soon");
    expect(shownValue("pregnancy.edd_source", "other")).toBe("other");
    expect(shownValue("first_visit_labs.hemoglobin", "10.8")).toBe("10.8");
  });
});

describe("patchFor", () => {
  it("puts each ticked value where the form keeps it", () => {
    const all = suggestionsFrom("pregnancy_record", RECORD_READY.fields, none);
    expect(patchFor(all)).toEqual({
      form: { blood_group: "O+" },
      pregnancy: {
        lmp: "2026-09-01",
        edd: "2027-06-08",
        edd_source: "ultrasound",
        gravida: "3",
        para: "2",
      },
      labs: {
        hemoglobin: "10.8",
        blood_glucose: "92",
        glucose_context: "fasting",
      },
      risk: { previous_c_section: "yes", diabetes: "no" },
    });
  });

  it("puts identity values on the form only", () => {
    const patch = patchFor(
      suggestionsFrom("id_document", ID_READY.fields, none)
    );
    expect(Object.keys(patch.form)).toEqual([
      "first_name",
      "last_name",
      "date_of_birth",
      "national_id",
      "address_line1",
      "phone",
    ]);
    expect(patch.pregnancy).toEqual({});
    expect(patch.labs).toEqual({});
    expect(patch.risk).toEqual({});
  });

  it("takes only a yes or a no for a risk answer, never anything else", () => {
    const patch = patchFor([
      { key: "pregnancy.diabetes", value: "maybe" },
      { key: "pregnancy.previous_c_section", value: "yes" },
    ]);
    expect(patch.risk).toEqual({ previous_c_section: "yes" });
  });

  it("skips an unknown key and an empty value", () => {
    expect(
      patchFor([
        { key: "mystery", value: "x" },
        { key: "first_name", value: "" },
      ])
    ).toEqual({
      form: {},
      pregnancy: {},
      labs: {},
      risk: {},
    });
  });

  it("counts what it will fill in", () => {
    expect(
      patchSize(
        patchFor(suggestionsFrom("pregnancy_record", RECORD_READY.fields, none))
      )
    ).toBe(11);
    expect(patchSize(patchFor([]))).toBe(0);
  });
});

describe("currentValuesOf", () => {
  const parts = {
    form: { first_name: "Ayesha", blood_group: "", phone: "0300" },
    pregnancy: {
      lmp: "2026-09-01",
      edd: "",
      edd_source: "lmp",
      gravida: "",
      para: "",
    },
    labs: { hemoglobin: "11", blood_glucose: "", glucose_context: "random" },
    risk: { diabetes: "no", previous_c_section: "unknown" },
  };

  it("reads each field by the reader's key", () => {
    const v = currentValuesOf(parts);
    expect(v.first_name).toBe("Ayesha");
    expect(v["pregnancy.lmp"]).toBe("2026-09-01");
    expect(v["first_visit_labs.hemoglobin"]).toBe("11");
    expect(v["pregnancy.diabetes"]).toBe("no");
  });

  it("leaves out an unanswered risk factor, and the two choices the form starts with", () => {
    const v = currentValuesOf(parts);
    expect("pregnancy.previous_c_section" in v).toBe(false);
    expect("pregnancy.edd_source" in v).toBe(false);
    expect("first_visit_labs.glucose_context" in v).toBe(false);
  });
});

describe("values the form cannot hold", () => {
  const guess = (key: string, value: string | number) => ({
    [key]: { value, confidence: 0.9, needs_attention: false, source_text: "x" },
  });

  it("never offers a date that is not year-month-day", () => {
    expect(
      suggestionsFrom(
        "id_document",
        guess("date_of_birth", "12 April 1994"),
        none
      )
    ).toEqual([]);
    expect(
      suggestionsFrom("id_document", guess("date_of_birth", "1994-4-12"), none)
    ).toEqual([]);
    expect(
      keys(
        suggestionsFrom(
          "id_document",
          guess("date_of_birth", "1994-04-12"),
          none
        )
      )
    ).toEqual(["date_of_birth"]);
  });

  it("never offers a blood group outside the eight the form has", () => {
    for (const bad of ["O", "C+", "o+", "A positive"]) {
      expect(
        suggestionsFrom("pregnancy_record", guess("blood_group", bad), none)
      ).toEqual([]);
    }
    expect(
      keys(
        suggestionsFrom("pregnancy_record", guess("blood_group", "AB-"), none)
      )
    ).toEqual(["blood_group"]);
  });

  it("never offers a dating source or glucose timing the form has no choice for", () => {
    expect(
      suggestionsFrom(
        "pregnancy_record",
        guess("pregnancy.edd_source", "guess"),
        none
      )
    ).toEqual([]);
    expect(
      suggestionsFrom(
        "pregnancy_record",
        guess("first_visit_labs.glucose_context", "after tea"),
        none
      )
    ).toEqual([]);
    expect(
      keys(
        suggestionsFrom(
          "pregnancy_record",
          guess("pregnancy.edd_source", "clinical"),
          none
        )
      )
    ).toEqual(["pregnancy.edd_source"]);
    expect(
      keys(
        suggestionsFrom(
          "pregnancy_record",
          guess("first_visit_labs.glucose_context", "post_meal_2h"),
          none
        )
      )
    ).toEqual(["first_visit_labs.glucose_context"]);
  });

  it("never offers a pregnancy count that is not one or two digits", () => {
    for (const bad of ["-1", "100", "3.5", "three"]) {
      expect(
        suggestionsFrom(
          "pregnancy_record",
          guess("pregnancy.gravida", bad),
          none
        )
      ).toEqual([]);
      expect(
        suggestionsFrom("pregnancy_record", guess("pregnancy.para", bad), none)
      ).toEqual([]);
    }
    expect(
      keys(
        suggestionsFrom("pregnancy_record", guess("pregnancy.para", 12), none)
      )
    ).toEqual(["pregnancy.para"]);
  });

  it("never offers a lab value that is not a plain number", () => {
    for (const bad of ["10,8", "ten", "1e3", "10.123", "-5", "1000"]) {
      expect(
        suggestionsFrom(
          "pregnancy_record",
          guess("first_visit_labs.hemoglobin", bad),
          none
        )
      ).toEqual([]);
      expect(
        suggestionsFrom(
          "pregnancy_record",
          guess("first_visit_labs.blood_glucose", bad),
          none
        )
      ).toEqual([]);
    }
    expect(
      keys(
        suggestionsFrom(
          "pregnancy_record",
          guess("first_visit_labs.hemoglobin", "10.8"),
          none
        )
      )
    ).toEqual(["first_visit_labs.hemoglobin"]);
  });

  it("keeps such a value out of the patch even when asked for directly", () => {
    const patch = patchFor([
      { key: "date_of_birth", value: "yesterday" },
      { key: "blood_group", value: "Z+" },
      { key: "pregnancy.edd_source", value: "guess" },
      { key: "first_visit_labs.glucose_context", value: "after tea" },
      { key: "pregnancy.gravida", value: "many" },
      { key: "first_visit_labs.hemoglobin", value: "ten" },
      { key: "first_name", value: "Ayesha" },
    ]);
    expect(patch).toEqual({
      form: { first_name: "Ayesha" },
      pregnancy: {},
      labs: {},
      risk: {},
    });
    expect(patchSize(patch)).toBe(1);
  });
});
