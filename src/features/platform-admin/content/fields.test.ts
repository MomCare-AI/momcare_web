import { describe, expect, it } from "vitest";

import {
  changedFields,
  editableFields,
  fromForm,
  specFor,
  toForm,
} from "./fields";

describe("content fields", () => {
  it("offers a danger sign its labels and an advice line its text, never the locked ones", () => {
    const kindFields = ["label_en", "label_ur", "text_en", "text_ur"];
    const sign = editableFields("danger_sign_text", kindFields, {
      label_en: "Bleeding",
      label_ur: "خون",
    });
    expect(sign.map((s) => s.name)).toEqual(["label_en", "label_ur"]);
    const advice = editableFields("danger_sign_text", kindFields, {
      text_en: "Go now",
      text_ur: "ابھی جائیں",
    });
    expect(advice.map((s) => s.name)).toEqual(["text_en", "text_ur"]);
  });

  it("offers every field of other kinds, in reading order, without the recording", () => {
    const names = editableFields(
      "weekly_content",
      ["body_ur", "title_en", "audio_ur", "body_en", "title_ur"],
      null
    ).map((s) => s.name);
    expect(names).toEqual(["title_en", "title_ur", "body_en", "body_ur"]);
  });

  it("reads Urdu fields right to left, and knows what an unlisted field is", () => {
    expect(specFor("body_ur").rtl).toBe(true);
    expect(specFor("title_en").rtl).toBeUndefined();
    expect(specFor("mystery_ur")).toMatchObject({
      label: "Mystery ur",
      rtl: true,
    });
  });

  it("turns the form into the values the server checks: trimmed, numbers as numbers, blank numbers left out", () => {
    const specs = ["title_en", "week_from", "order", "active"].map(specFor);
    const payload = fromForm(specs, {
      title_en: "  Iron  ",
      week_from: "14",
      order: "",
      active: false,
    });
    expect(payload).toEqual({ title_en: "Iron", week_from: 14, active: false });
  });

  it("drops empty helpline rows and empty optional parts", () => {
    const specs = [specFor("lines")];
    const payload = fromForm(specs, {
      lines: [
        { name: " Line A ", number: "+92 300 000", hours: "", note: "" },
        { name: "", number: "", hours: "", note: "" },
        { name: "Line B", number: "111", hours: "24 h", note: "Urdu" },
      ],
    });
    expect(payload.lines).toEqual([
      { name: "Line A", number: "+92 300 000" },
      { name: "Line B", number: "111", hours: "24 h", note: "Urdu" },
    ]);
  });

  it("starts from what is saved, one empty helpline row when there is none, and 'shown' on by default", () => {
    const specs = ["lines", "active", "order"].map(specFor);
    const blank = toForm(specs, null);
    expect(blank.lines).toHaveLength(1);
    expect(blank.active).toBe(true);
    expect(blank.order).toBe("");
    const saved = toForm(specs, {
      active: false,
      order: 3,
      lines: [{ name: "A", number: "1" }],
    });
    expect(saved).toMatchObject({ active: false, order: "3" });
    expect(saved.lines).toEqual([
      { name: "A", number: "1", hours: "", note: "" },
    ]);
  });

  it("sends only what changed, or everything when there is nothing to compare with", () => {
    const base = { subject: "A", body: "B" };
    expect(changedFields(base, { subject: "A", body: "B2" })).toEqual({
      body: "B2",
    });
    expect(changedFields(base, { subject: "A", body: "B" })).toEqual({});
    expect(changedFields(null, { subject: "A" })).toEqual({ subject: "A" });
  });
});
