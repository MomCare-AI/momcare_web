import { describe, expect, it } from "vitest";

import { BARE, COMPLETED, WAITING } from "./testing/closures";
import {
  DECISION,
  NOTE_MAX,
  REASON_MAX,
  STATUS_BADGE,
  STATUS_FILTERS,
  STATUS_LABEL,
  decisionProblem,
  personName,
  summaryLines,
} from "./words";

describe("who she is on the screen", () => {
  it("prefers the account's name, then her record's own copy, then the e-mail", () => {
    expect(personName(WAITING)).toBe("Amina Khan");
    expect(
      personName({
        ...WAITING,
        account: { ...WAITING.account, name: "Account Name" },
      })
    ).toBe("Account Name");
    // After a closure the account's name is cleared but her record keeps its own copy.
    expect(personName(COMPLETED)).toBe("Hina Ali");
    expect(personName(BARE)).toBe("sara@example.com");
  });
});

describe("the filters and the words for each state", () => {
  it("lists waiting first, and all last with no status", () => {
    expect(STATUS_FILTERS.map((f) => [f.value, f.label])).toEqual([
      ["pending", "Waiting"],
      ["completed", "Completed"],
      ["rejected", "Rejected"],
      ["", "All"],
    ]);
  });

  it("names and colours every state, calling a waiting request the one to notice", () => {
    expect(STATUS_LABEL).toEqual({
      pending: "Waiting",
      completed: "Completed",
      rejected: "Rejected",
    });
    expect(STATUS_BADGE.pending).toBe("mc-badge mc-badge-medium");
    expect(STATUS_BADGE.completed).toBe("mc-badge mc-badge-neutral");
    expect(STATUS_BADGE.rejected).toBe("mc-badge mc-badge-stable");
  });
});

describe("what was done to the account", () => {
  it("says each thing the server reports, and that the medical record was kept", () => {
    expect(summaryLines(COMPLETED.summary!)).toEqual([
      "2 sign-in sessions ended",
      "9 account details cleared",
      "Profile details cleared",
      "0 join requests withdrawn",
      "1 emergency contacts removed from the account",
      "Medical record kept unchanged",
    ]);
  });

  it("says one session in the singular", () => {
    expect(summaryLines({ sessions_ended: 1 })).toEqual([
      "1 sign-in session ended",
    ]);
  });

  it("says only what the server reported, and nothing it did not", () => {
    expect(summaryLines({})).toEqual([]);
    expect(
      summaryLines({
        profile_cleared: false,
        clinical_record: "something else",
      })
    ).toEqual([]);
  });
});

describe("the two decisions", () => {
  it("completing is the dangerous one, rejecting is not", () => {
    expect(DECISION.complete.danger).toBe(true);
    expect(DECISION.reject.danger).toBe(false);
  });

  it("names her in each dialog's title", () => {
    expect(DECISION.complete.title("Amina")).toBe("Close Amina's account");
    expect(DECISION.reject.title("Amina")).toBe("Keep Amina's account open");
  });

  it("says plainly that closing cannot be undone and keeps the medical record", () => {
    expect(DECISION.complete.subtitle).toContain("cannot be restored");
    expect(DECISION.complete.subtitle).toContain(
      "medical record at this hospital is kept exactly as it is"
    );
    expect(DECISION.reject.subtitle).toContain(
      "She reads your reason in the app."
    );
  });

  it("makes the note optional and the reason required, in the hints", () => {
    expect(DECISION.complete.field).toBe("Note");
    expect(DECISION.complete.hint).toBe("Optional. Kept with the decision.");
    expect(DECISION.reject.field).toBe("Reason");
    expect(DECISION.reject.hint).toBe("Required. She will read this.");
  });

  it("confirms with its own words while it saves", () => {
    expect(DECISION.complete.confirm).toBe("Close the account");
    expect(DECISION.complete.pending).toBe("Closing…");
    expect(DECISION.reject.confirm).toBe("Keep it open");
    expect(DECISION.reject.pending).toBe("Saving…");
  });

  it("tells the page what happened", () => {
    expect(DECISION.complete.done).toBe(
      "Account closed. Her medical record was kept."
    );
    expect(DECISION.reject.done).toBe(
      "Request rejected. Her account stays open; she reads your reason in the app."
    );
  });
});

describe("the text before it is sent", () => {
  it("lets a closing go with no note", () => {
    expect(decisionProblem("complete", "")).toBeNull();
    expect(decisionProblem("complete", "   ")).toBeNull();
  });

  it("asks for a reason when keeping the account open, and a blank one is not a reason", () => {
    expect(decisionProblem("reject", "")).toBe(
      "Give a reason: she reads it in the app."
    );
    expect(decisionProblem("reject", "  \n ")).toBe(
      "Give a reason: she reads it in the app."
    );
    expect(decisionProblem("reject", "Please call us.")).toBeNull();
  });

  it("holds a note and a reason to 500 characters, counting what is kept", () => {
    expect(NOTE_MAX).toBe(500);
    expect(REASON_MAX).toBe(500);
    expect(decisionProblem("complete", "a".repeat(500))).toBeNull();
    expect(decisionProblem("complete", "a".repeat(501))).toBe(
      "Keep it to 500 characters or fewer."
    );
    expect(decisionProblem("reject", "a".repeat(500))).toBeNull();
    expect(decisionProblem("reject", "a".repeat(501))).toBe(
      "Keep it to 500 characters or fewer."
    );
    // Spaces around the text are not kept, so they do not count against the limit.
    expect(decisionProblem("complete", ` ${"a".repeat(500)} `)).toBeNull();
  });
});
