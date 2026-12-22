import { describe, expect, it } from "vitest";

import { ApiError } from "@/core/api/request";

import {
  EPDS,
  EPDS_CALM,
  EPDS_POSITIVE,
  EPDS_SELF_HARM,
  PHQ9,
  PHQ_FOLLOWED,
} from "./testing/mentalHealth";
import {
  AHEAD_MS,
  NOTE_MAX,
  buildFollowUp,
  buildScreening,
  followUpProblem,
  isFeatureOff,
  lineText,
  outcomeLabel,
  savedText,
  scoreText,
  screeningProblem,
  instrumentsIn,
  scorePoints,
} from "./words";

const ZONE = "Asia/Karachi";
// 2026-12-08 12:00 on the hospital's clock = 07:00 UTC.
const NOW = Date.parse("2026-12-08T07:00:00Z");
const DAY = 86_400_000;

describe("screeningProblem", () => {
  const all = { 1: 3, 2: 0, 3: 3 };

  it("accepts a complete screening asked just now", () => {
    expect(
      screeningProblem(EPDS, all, "2026-12-08T12:00", ZONE, NOW)
    ).toBeNull();
  });

  it("needs a questionnaire", () => {
    expect(
      screeningProblem(undefined, all, "2026-12-08T12:00", ZONE, NOW)
    ).toBe("Choose the questionnaire.");
  });

  it("names the first required question left unanswered, and an answer of zero counts as an answer", () => {
    expect(screeningProblem(EPDS, {}, "2026-12-08T12:00", ZONE, NOW)).toBe(
      "Answer question 1."
    );
    expect(
      screeningProblem(EPDS, { 1: 0, 3: 0 }, "2026-12-08T12:00", ZONE, NOW)
    ).toBe("Answer question 2.");
    expect(
      screeningProblem(
        EPDS,
        { 1: 0, 2: 0, 3: 0 },
        "2026-12-08T12:00",
        ZONE,
        NOW
      )
    ).toBeNull();
  });

  it("does not need the optional question", () => {
    expect(
      screeningProblem(
        PHQ9,
        { 1: 0, 2: 0, 3: 0 },
        "2026-12-08T12:00",
        ZONE,
        NOW
      )
    ).toBeNull();
  });

  it("needs the time it was asked, as a date and a time", () => {
    expect(screeningProblem(EPDS, all, "", ZONE, NOW)).toBe(
      "Say when it was asked."
    );
    expect(screeningProblem(EPDS, all, "yesterday", ZONE, NOW)).toBe(
      "Enter when it was asked as a date and a time."
    );
  });

  it("allows up to five minutes ahead on the hospital's clock, and no more", () => {
    expect(AHEAD_MS).toBe(300_000);
    expect(
      screeningProblem(EPDS, all, "2026-12-08T12:05", ZONE, NOW)
    ).toBeNull();
    expect(screeningProblem(EPDS, all, "2026-12-08T12:06", ZONE, NOW)).toBe(
      "The time it was asked cannot be in the future."
    );
  });

  it("allows 30 days back and no more", () => {
    expect(new Date(NOW - 30 * DAY).toISOString()).toBe(
      "2026-11-08T07:00:00.000Z"
    );
    expect(
      screeningProblem(EPDS, all, "2026-11-08T12:00", ZONE, NOW)
    ).toBeNull();
    expect(screeningProblem(EPDS, all, "2026-11-08T11:59", ZONE, NOW)).toBe(
      "A screening can be recorded up to 30 days after it was asked."
    );
  });
});

describe("buildScreening", () => {
  it("sends the chosen indexes in question order, English, and the time as UTC", () => {
    expect(
      buildScreening(EPDS, { 3: 3, 1: 3, 2: 0 }, "2026-12-08T12:00", ZONE)
    ).toEqual({
      instrument: "epds",
      answers: [3, 0, 3],
      language: "en",
      completed_at: "2026-12-08T07:00:00.000Z",
    });
  });

  it("sends an answer of zero", () => {
    expect(
      buildScreening(EPDS, { 1: 0, 2: 0, 3: 0 }, "2026-12-08T12:00", ZONE)
        .answers
    ).toEqual([0, 0, 0]);
  });

  it("leaves the optional last question out when it was not answered, and keeps it when it was", () => {
    expect(
      buildScreening(PHQ9, { 1: 1, 2: 0, 3: 0 }, "2026-12-08T12:00", ZONE)
        .answers
    ).toEqual([1, 0, 0]);
    expect(
      buildScreening(PHQ9, { 1: 1, 2: 0, 3: 0, 4: 2 }, "2026-12-08T12:00", ZONE)
        .answers
    ).toEqual([1, 0, 0, 2]);
  });
});

describe("the score in words", () => {
  it("says the score and the line it is held against", () => {
    expect(scoreText(EPDS_POSITIVE)).toBe("Score 14 of 30");
    expect(lineText(EPDS_POSITIVE)).toBe("At or above the follow-up line (13)");
    expect(lineText(EPDS_SELF_HARM)).toBe("Below the follow-up line (13)");
    expect(lineText(PHQ_FOLLOWED)).toBe("At or above the follow-up line (10)");
  });

  it("says after saving that it is not a diagnosis, and names a self-harm answer", () => {
    expect(savedText(EPDS_POSITIVE)).toBe(
      "EPDS saved: score 14 of 30. At or above the follow-up line (13). A screening result, not a diagnosis."
    );
    expect(savedText(EPDS_SELF_HARM)).toBe(
      "EPDS saved: score 9 of 30. Below the follow-up line (13). A screening result, not a diagnosis. Her answer to the question about harming herself raised a High alert."
    );
  });
});

describe("follow-ups", () => {
  it("needs an outcome and holds the note to 2000 characters", () => {
    expect(followUpProblem("", "")).toBe("Choose what was done.");
    expect(followUpProblem("referred", "x".repeat(NOTE_MAX))).toBeNull();
    expect(followUpProblem("referred", "x".repeat(NOTE_MAX + 1))).toBe(
      "The note is at most 2000 characters."
    );
  });

  it("sends the note only when it says something, trimmed", () => {
    expect(buildFollowUp("contacted", "  Called.  ")).toEqual({
      outcome: "contacted",
      note: "Called.",
    });
    expect(buildFollowUp("contacted", "   ")).toEqual({ outcome: "contacted" });
  });

  it("names an outcome in words, falling back to the server's", () => {
    expect(outcomeLabel("already_in_care")).toBe("Already in care");
    expect(outcomeLabel("something_new", "Something new")).toBe(
      "Something new"
    );
  });
});

describe("isFeatureOff", () => {
  it("knows the switched-off refusal by its code and nothing else", () => {
    expect(isFeatureOff(new ApiError("x", 403, "feature_disabled"))).toBe(true);
    expect(isFeatureOff(new ApiError("x", 403, "forbidden"))).toBe(false);
    expect(isFeatureOff(new Error("feature_disabled"))).toBe(false);
  });
});

describe("the score chart", () => {
  const list = [EPDS_POSITIVE, EPDS_SELF_HARM, PHQ_FOLLOWED, EPDS_CALM];

  it("names each questionnaire once, the newest first", () => {
    expect(instrumentsIn(list)).toEqual([
      { code: "epds", name: "EPDS" },
      { code: "phq9", name: "PHQ-9" },
    ]);
    expect(instrumentsIn([])).toEqual([]);
  });

  it("draws one questionnaire at a time, oldest first, each against its own line", () => {
    const epds = scorePoints(list, "epds");
    expect(epds.map((p) => p.at)).toEqual(
      [EPDS_CALM, EPDS_SELF_HARM, EPDS_POSITIVE].map((s) => s.completed_at)
    );
    expect(epds[0]).toMatchObject({
      score: 4,
      max: 30,
      threshold: 13,
      above: false,
    });
    expect(scorePoints(list, "phq9")).toHaveLength(1);
  });
});
