import { describe, expect, it } from "vitest";

import { ApiError, fieldMessages, qs, refusalMessages } from "./request";

describe("fieldMessages", () => {
  it("reads DRF lists, flat strings and nested lists alike", () => {
    expect(
      fieldMessages({
        detail: "ignored",
        code: "ignored",
        collected_on: ["Not in the future."],
        "results[0].value": "Hemoglobin must be 2 to 25.",
        lines: [{ number: ["Digits only."] }, {}],
      })
    ).toEqual({
      collected_on: ["Not in the future."],
      "results[0].value": ["Hemoglobin must be 2 to 25."],
      "lines.0.number": ["Digits only."],
    });
  });

  it("is empty for anything that is not an object", () => {
    expect(fieldMessages(null)).toEqual({});
    expect(fieldMessages("text")).toEqual({});
    expect(fieldMessages([1])).toEqual({});
  });
});

describe("qs", () => {
  it("leaves out what is not set", () => {
    expect(qs({ a: 1, b: "", c: undefined, d: null, e: false, f: "x y" })).toBe(
      "?a=1&e=false&f=x+y"
    );
    expect(qs({})).toBe("");
  });
});

describe("refusalMessages", () => {
  const refused = (body: Record<string, unknown>) =>
    new ApiError(
      typeof body.detail === "string" ? body.detail : "Request failed.",
      409,
      typeof body.code === "string" ? body.code : undefined,
      fieldMessages(body),
      body
    );

  it("tells the server's own sentence and not the machine values sent beside it", () => {
    const e = refused({
      detail: "This reminder already has an open task.",
      code: "task_exists",
      task: {
        id: "11111111-1111-1111-1111-111111111111",
        status: "open",
        priority: "soon",
      },
    });
    expect(refusalMessages(e)).toEqual([
      "This reminder already has an open task.",
    ]);
  });

  it("lists every field's messages when there is no sentence, without repeats", () => {
    const e = refused({
      title: ["This field is required."],
      items: {
        "0": { patient: ["No such patient at your hospital."] },
        "1": { patient: ["No such patient at your hospital."] },
      },
    });
    expect(refusalMessages(e)).toEqual([
      "This field is required.",
      "No such patient at your hospital.",
    ]);
  });

  it("falls back to the error's own message, and copes with something that is not an API error", () => {
    expect(refusalMessages(refused({}))).toEqual(["Request failed."]);
    expect(refusalMessages(new Error("offline"))).toEqual(["offline"]);
    expect(refusalMessages("odd", "Try again.")).toEqual(["Try again."]);
  });
});
