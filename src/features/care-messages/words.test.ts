import { describe, expect, it } from "vitest";

import {
  OVERDUE_ROW,
  SELF_HARM_ROW,
  URGENT_ROW,
  message,
} from "./testing/messages";
import {
  authorLine,
  dueText,
  handledLine,
  isInboxStatus,
  selfHarmFirst,
  spanText,
} from "./words";

describe("care message words", () => {
  it("says a span briefly, rounded down", () => {
    expect(spanText(25 * 60000)).toBe("25 min");
    expect(spanText(3 * 3600000 + 59 * 60000)).toBe("3 h");
    expect(spanText(28 * 3600000)).toBe("1 d 4 h");
    expect(spanText(48 * 3600000)).toBe("2 d");
    expect(spanText(-5)).toBe("0 min");
  });

  it("says how long is left, or how late it is", () => {
    const now = Date.parse("2026-12-21T10:00:00Z");
    expect(dueText("2026-12-21T15:00:00Z", now)).toEqual({
      text: "Due in 5 h",
      overdue: false,
    });
    expect(dueText("2026-12-21T08:00:00Z", now)).toEqual({
      text: "Overdue by 2 h",
      overdue: true,
    });
    expect(dueText(null, now)).toBeNull();
  });

  it("names a team writer with their role", () => {
    expect(
      authorLine(
        message({
          direction: "from_team",
          author: {
            id: "u",
            name: "Sara Ali",
            role: "nurse",
            role_label: "Nurse",
          },
        })
      )
    ).toBe("Sara Ali · Nurse");
    expect(authorLine(message({ direction: "from_team", author: null }))).toBe(
      "Care team"
    );
  });

  it("says how her message was closed, in the server's four ways", () => {
    const closed = (how: string) =>
      handledLine(
        message({
          is_open: false,
          handled_at: "2026-12-21T10:00:00Z",
          handled_how: how,
        })
      );
    expect(closed("reply")).toBe("Answered");
    expect(closed("marked")).toBe("Handled without a reply");
    expect(closed("task_completed")).toBe("Closed when its task was done");
    expect(closed("transferred")).toBe("Closed: she was transferred");
    expect(handledLine(message())).toBeNull();
  });

  it("knows the inbox filters", () => {
    expect(isInboxStatus("overdue")).toBe(true);
    expect(isInboxStatus("all")).toBe(false);
    expect(isInboxStatus(null)).toBe(false);
  });
});

describe("self-harm first", () => {
  it("moves self-harm rows to the top and keeps the rest in the server's order", () => {
    const ids = (rows: (typeof URGENT_ROW)[]) => rows.map((r) => r.patient?.id);
    expect(
      ids(selfHarmFirst([URGENT_ROW, OVERDUE_ROW, SELF_HARM_ROW]))
    ).toEqual(["p4", "p2", "p3"]);
    expect(ids(selfHarmFirst([URGENT_ROW, OVERDUE_ROW]))).toEqual(["p2", "p3"]);
  });
});
