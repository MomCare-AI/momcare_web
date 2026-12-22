import { describe, expect, it } from "vitest";

import {
  BODY_MAX,
  PRIORITY_BADGE,
  SEVERITY_ALERT,
  STATE_FILTERS,
  STATUS_BADGE,
  SUBJECT_MAX,
  buildTicket,
  byDay,
  emptyTicket,
  replyProblem,
  ticketProblem,
  type TicketForm,
} from "./words";

const ok = (over: Partial<TicketForm> = {}): TicketForm => ({
  subject: "Alert emails are late",
  category: "bug",
  priority: "high",
  body: "They arrive ten minutes late.",
  confirmed: true,
  ...over,
});

describe("the server's limits and the look of each state", () => {
  it("keeps the server's own limits: 150 characters for a subject, 5000 for a message", () => {
    expect(SUBJECT_MAX).toBe(150);
    expect(BODY_MAX).toBe(5000);
  });

  it("colours each state of a request", () => {
    expect(STATUS_BADGE).toEqual({
      open: "mc-badge-info",
      waiting_on_customer: "mc-badge-medium",
      waiting_on_platform: "mc-badge-info",
      resolved: "mc-badge-stable",
      closed: "mc-badge-neutral",
    });
  });

  it("colours only the two urgent priorities", () => {
    expect(PRIORITY_BADGE).toEqual({
      low: "mc-badge-neutral",
      normal: "mc-badge-neutral",
      high: "mc-badge-medium",
      urgent: "mc-badge-high",
    });
  });

  it("makes only a warning look like an error", () => {
    expect(SEVERITY_ALERT).toEqual({
      info: "mc-alert-notice",
      maintenance: "mc-alert-notice",
      warning: "mc-alert-error",
    });
  });

  it("offers the filters in the order open, finished, all, and only the last has no state", () => {
    expect(STATE_FILTERS.map((f) => [f.value, f.label])).toEqual([
      ["active", "Open"],
      ["ended", "Finished"],
      ["", "All"],
    ]);
  });
});

describe("a new request", () => {
  it("starts as 'other', normal, unconfirmed and empty", () => {
    expect(emptyTicket()).toEqual({
      subject: "",
      category: "other",
      priority: "normal",
      body: "",
      confirmed: false,
    });
  });

  it("is accepted when it has a subject, a message and the confirmation", () => {
    expect(ticketProblem(ok())).toBeNull();
  });

  it("asks for a subject first, and a blank one does not count", () => {
    expect(ticketProblem(ok({ subject: "" }))).toBe(
      "Write a one-line subject."
    );
    expect(ticketProblem(ok({ subject: "   " }))).toBe(
      "Write a one-line subject."
    );
  });

  it("refuses a subject over the limit but accepts one exactly at it", () => {
    expect(ticketProblem(ok({ subject: "a".repeat(SUBJECT_MAX) }))).toBeNull();
    expect(ticketProblem(ok({ subject: "a".repeat(SUBJECT_MAX + 1) }))).toBe(
      `The subject is at most ${SUBJECT_MAX} characters.`
    );
  });

  it("measures the subject without the spaces around it", () => {
    expect(
      ticketProblem(ok({ subject: ` ${"a".repeat(SUBJECT_MAX)} ` }))
    ).toBeNull();
  });

  it("measures the message without the spaces around it", () => {
    expect(
      ticketProblem(ok({ body: ` ${"a".repeat(BODY_MAX)}\n` }))
    ).toBeNull();
  });

  it("asks for the message, and a blank one does not count", () => {
    expect(ticketProblem(ok({ body: "" }))).toBe("Tell us what happened.");
    expect(ticketProblem(ok({ body: " \n " }))).toBe("Tell us what happened.");
  });

  it("refuses a message over the limit but accepts one exactly at it", () => {
    expect(ticketProblem(ok({ body: "a".repeat(BODY_MAX) }))).toBeNull();
    expect(ticketProblem(ok({ body: "a".repeat(BODY_MAX + 1) }))).toBe(
      `The message is at most ${BODY_MAX} characters.`
    );
  });

  it("will not go without the confirmation that it holds no patient details", () => {
    expect(ticketProblem(ok({ confirmed: false }))).toBe(
      "Confirm that the request has no patient details."
    );
  });

  it("reports the subject before the message and the message before the confirmation", () => {
    expect(ticketProblem(ok({ subject: "", body: "", confirmed: false }))).toBe(
      "Write a one-line subject."
    );
    expect(ticketProblem(ok({ body: "", confirmed: false }))).toBe(
      "Tell us what happened."
    );
  });

  it("always carries the confirmation flag, whatever the form said", () => {
    expect(
      buildTicket(ok({ confirmed: false })).confirm_no_patient_details
    ).toBe(true);
  });

  it("is sent with the kind and the urgency that were picked", () => {
    const sent = buildTicket(ok({ category: "billing", priority: "low" }));
    expect([sent.category, sent.priority]).toEqual(["billing", "low"]);
  });

  it("is sent trimmed, with the server's own confirmation flag always true", () => {
    expect(buildTicket(ok({ subject: "  Late  ", body: "\nText\n" }))).toEqual({
      subject: "Late",
      category: "bug",
      priority: "high",
      body: "Text",
      confirm_no_patient_details: true,
    });
  });
});

describe("a reply", () => {
  it("needs words", () => {
    expect(replyProblem("")).toBe("Write a message first.");
    expect(replyProblem("  \n ")).toBe("Write a message first.");
    expect(replyProblem("Thanks")).toBeNull();
  });

  it("measures the words without the spaces around them", () => {
    expect(replyProblem(` ${"a".repeat(BODY_MAX)} `)).toBeNull();
  });

  it("has the same limit as a request, exactly at it allowed", () => {
    expect(replyProblem("a".repeat(BODY_MAX))).toBeNull();
    expect(replyProblem("a".repeat(BODY_MAX + 1))).toBe(
      `The message is at most ${BODY_MAX} characters.`
    );
  });
});

describe("messages under their day", () => {
  const at = (id: string, created_at: string) => ({
    id,
    from_platform: false,
    author_name: "Dr Hina Malik",
    body: "",
    redacted: false,
    created_at,
  });

  it("starts a new day on the hospital's calendar, not on UTC's", () => {
    // 20:30Z on the 7th is already 01:30 on the 8th in Karachi.
    const groups = byDay(
      [
        at("a", "2026-12-07T06:00:00Z"),
        at("b", "2026-12-07T18:00:00Z"),
        at("c", "2026-12-07T20:30:00Z"),
      ],
      "Asia/Karachi"
    );
    expect(groups.map((g) => g.messages.map((m) => m.id))).toEqual([
      ["a", "b"],
      ["c"],
    ]);
  });

  it("gives nothing for a conversation with no messages", () => {
    expect(byDay([], "Asia/Karachi")).toEqual([]);
  });
});
