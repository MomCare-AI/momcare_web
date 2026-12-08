import { describe, expect, it } from "vitest";

import { HUSBAND, SISTER } from "./testing/record";
import {
  MAX_CONTACTS,
  NOTE_MAX,
  REASON_MAX,
  buildConsent,
  buildContact,
  buildDeactivation,
  canAddContact,
  canRemoveContact,
  consentProblem,
  consentResultText,
  contactChanges,
  contactFormFrom,
  contactProblems,
  emptyContact,
  helpFor,
  historyChangeText,
  purposeLabel,
  reasonProblem,
  recordedText,
} from "./words";

describe("what she answered", () => {
  it("needs an answer of agreed or withdrawn", () => {
    expect(consentProblem("", "")).toBe("Choose what she answered.");
    expect(consentProblem("not_recorded", "")).toBe(
      "Choose what she answered."
    );
    expect(consentProblem("granted", "")).toBeNull();
    expect(consentProblem("withdrawn", "")).toBeNull();
  });

  it("holds the note to 500 characters", () => {
    expect(consentProblem("granted", "x".repeat(NOTE_MAX))).toBeNull();
    expect(consentProblem("granted", "x".repeat(NOTE_MAX + 1))).toBe(
      "The note is at most 500 characters."
    );
  });

  it("sends the purpose and answer, and a trimmed note only when there is one", () => {
    expect(buildConsent("family_alerts", "granted", "")).toEqual({
      purpose: "family_alerts",
      status: "granted",
    });
    expect(buildConsent("family_alerts", "granted", "   ")).toEqual({
      purpose: "family_alerts",
      status: "granted",
    });
    expect(
      buildConsent("emergency_location", "withdrawn", "  on the form  ")
    ).toEqual({
      purpose: "emergency_location",
      status: "withdrawn",
      note: "on the form",
    });
  });
});

describe("saying what was recorded", () => {
  const base = { purpose: "family_alerts" as const, label: "Family alerts" };
  const state = (changed: boolean, status: "granted" | "withdrawn") =>
    ({
      ...base,
      status,
      granted: status === "granted",
      text_version: "v",
      current_text_version: "v",
      changed_at: null,
      recorded_via: "staff",
      recorded_by: null,
      changed,
    }) as never;

  it("says she agreed or withdrew", () => {
    expect(consentResultText(state(true, "granted"))).toBe(
      "Family alerts: she agreed. It is now on her record."
    );
    expect(consentResultText(state(true, "withdrawn"))).toBe(
      "Family alerts: she withdrew. It is now on her record."
    );
  });

  it("says when nothing changed", () => {
    expect(consentResultText(state(false, "granted"))).toBe(
      "Family alerts: this was already recorded, so nothing changed."
    );
  });

  it("writes a change as before and after, and a first answer as such", () => {
    expect(historyChangeText("granted", "withdrawn")).toBe(
      "Withdrawn → Agreed"
    );
    expect(historyChangeText("granted", "not_recorded")).toBe(
      "Not asked yet → Agreed"
    );
    expect(historyChangeText("withdrawn", "")).toBe("First answer: Withdrawn");
  });

  it("says who recorded it, with their role", () => {
    expect(recordedText("patient_app", null)).toBe("She answered in her app");
    expect(
      recordedText("staff", { id: "u", name: "Sana Malik", role_code: "nurse" })
    ).toBe("Recorded by Sana Malik (Nurse)");
    expect(
      recordedText("staff", {
        id: "u",
        name: "Sana Malik",
        role_code: "somebody_new",
      })
    ).toBe("Recorded by Sana Malik");
    expect(recordedText("staff", null)).toBe("Recorded by staff");
    expect(recordedText(null, null)).toBe("");
  });

  it("names every consent purpose and says what it lets happen", () => {
    for (const p of [
      "family_alerts",
      "ngo_band_programme",
      "emergency_location",
      "document_storage",
      "ai_meal_recognition",
    ] as const)
      expect(helpFor(p).length).toBeGreaterThan(20);
    expect(
      purposeLabel("family_alerts", [
        { purpose: "family_alerts", label: "Family alerts" },
      ])
    ).toBe("Family alerts");
    expect(purposeLabel("document_storage", [])).toBe("document_storage");
  });
});

describe("an emergency contact", () => {
  const form = (over: Partial<ReturnType<typeof emptyContact>> = {}) => ({
    ...emptyContact(),
    name: "Amna Bibi",
    relation: "Sister",
    phone: "03007654399",
    ...over,
  });

  it("needs a name, a relation and a phone number", () => {
    const p = contactProblems(emptyContact());
    expect(Object.keys(p).sort()).toEqual(["name", "phone", "relation"]);
    expect(contactProblems(form())).toEqual({});
  });

  it("checks the name and relation as people's names", () => {
    expect(contactProblems(form({ name: "Amna 2" })).name).toMatch(
      /cannot contain numbers/
    );
    expect(contactProblems(form({ relation: "S1ster" })).relation).toMatch(
      /cannot contain numbers/
    );
  });

  it("checks the phone number's shape, and the email only when there is one", () => {
    expect(contactProblems(form({ phone: "123" })).phone).toMatch(
      /7 to 15 digits/
    );
    expect(contactProblems(form({ email: "" }))).toEqual({});
    expect(contactProblems(form({ email: "not-an-email" })).email).toMatch(
      /valid email/
    );
    expect(contactProblems(form({ email: "a@b.com" }))).toEqual({});
  });

  it("sends the trimmed fields, an email only if given, and the mark only if set", () => {
    expect(
      buildContact(form({ name: " Amna Bibi ", phone: " 03007654399 " }))
    ).toEqual({
      name: "Amna Bibi",
      relation: "Sister",
      phone: "03007654399",
    });
    expect(buildContact(form({ email: " a@b.com ", primary: true }))).toEqual({
      name: "Amna Bibi",
      relation: "Sister",
      phone: "03007654399",
      email: "a@b.com",
      is_primary: true,
    });
  });

  it("sends nothing for a contact that was not changed", () => {
    expect(contactChanges(contactFormFrom(SISTER), SISTER)).toEqual({});
    expect(
      contactChanges(
        { ...contactFormFrom(SISTER), name: " Amna Bibi " },
        SISTER
      )
    ).toEqual({});
  });

  it("sends only the fields that changed, with a cleared email as blank", () => {
    expect(
      contactChanges(
        { ...contactFormFrom(SISTER), phone: "03000000001" },
        SISTER
      )
    ).toEqual({ phone: "03000000001" });
    expect(
      contactChanges({ ...contactFormFrom(SISTER), email: "" }, SISTER)
    ).toEqual({ email: "" });
    expect(
      contactChanges(
        { ...contactFormFrom(SISTER), relation: "Cousin", name: "Amna B" },
        SISTER
      )
    ).toEqual({
      relation: "Cousin",
      name: "Amna B",
    });
  });

  it("sends the first-to-call mark only to take it, never to give it up", () => {
    expect(
      contactChanges({ ...contactFormFrom(HUSBAND), primary: true }, HUSBAND)
    ).toEqual({ is_primary: true });
    expect(
      contactChanges({ ...contactFormFrom(SISTER), primary: false }, SISTER)
    ).toEqual({});
  });

  it("holds her to five contacts and never removes the last one", () => {
    const list = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...SISTER, id: `c${i}` }));
    expect(MAX_CONTACTS).toBe(5);
    expect(canAddContact(list(4))).toBe(true);
    expect(canAddContact(list(5))).toBe(false);
    expect(canRemoveContact(list(1))).toBe(false);
    expect(canRemoveContact(list(2))).toBe(true);
  });
});

describe("deactivating her", () => {
  it("holds the reason to 500 characters", () => {
    expect(reasonProblem("x".repeat(REASON_MAX))).toBeNull();
    expect(reasonProblem("x".repeat(REASON_MAX + 1))).toBe(
      "The reason is at most 500 characters."
    );
  });

  it("sends a trimmed reason, or none at all", () => {
    expect(buildDeactivation("  Moved away  ")).toEqual({
      reason: "Moved away",
    });
    expect(buildDeactivation("")).toEqual({});
    expect(buildDeactivation("   ")).toEqual({});
  });
});
