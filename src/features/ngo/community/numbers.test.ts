import { describe, expect, it } from "vitest";

import { dueBars, monthWord, resultBars, toVisit, workerBars } from "./numbers";
import type { CommunityMember, SurveyQuestionResult } from "./types";

const NOW = new Date(2026, 11, 22).getTime();
const member = (
  id: string,
  due: string | null,
  lastVisit: string | null,
  over: Partial<CommunityMember> = {}
) =>
  ({
    id,
    expected_delivery_month: due,
    last_visit_at: lastVisit,
    status: "active",
    deidentified: false,
    assigned_worker: { id: "w1", name: "Imran Ali" },
    ...over,
  }) as CommunityMember;

const WOMEN = [
  member("a", "2027-02", "2026-12-20T09:00:00Z"),
  member("b", "2027-02", "2026-10-01T09:00:00Z", { assigned_worker: null }),
  member("c", "2026-12", null),
  member("d", "2026-11", "2026-12-01T09:00:00Z"),
  member("e", null, null),
  member("gone", "2027-02", null, { status: "withdrawn", deidentified: true }),
];

const total = (bars: { parts: { value: number }[] }[]) =>
  bars.flatMap((b) => b.parts).reduce((n, p) => n + p.value, 0);

describe("counting the register", () => {
  it("puts each baby in its month and leaves out a woman who withdrew", () => {
    const bars = dueBars(WOMEN, NOW);
    expect(bars.map((b) => b.label).slice(0, 4)).toEqual([
      "Earlier",
      "Dec",
      "Jan",
      "Feb",
    ]);
    expect(bars[3].parts).toEqual([
      { key: "seen", value: 1 },
      { key: "unseen", value: 1 },
    ]);
    // One has no due month and one withdrew.
    expect(total(bars)).toBe(4);
  });

  it("counts every active woman under her worker, or under nobody", () => {
    const bars = workerBars(WOMEN, NOW);
    expect(bars.map((b) => b.label)).toEqual(["Imran Ali", "Nobody yet"]);
    expect(total(bars)).toBe(5);
  });

  it("lists who to visit, the soonest baby first", () => {
    expect(toVisit(WOMEN, NOW).map((m) => m.id)).toEqual(["c", "b", "e"]);
    expect(monthWord("2027-02")).toBe("Feb 2027");
  });
});

describe("survey answers", () => {
  const question = (counts?: SurveyQuestionResult["counts"]) =>
    ({ code: "q", text: "", type: "rating", answered: 9, counts }) as const;

  it("draws whole counts and never guesses a hidden one", () => {
    expect(resultBars(question({ "4": 5, "5": 9 }))).toEqual([
      { key: "4", value: 5 },
      { key: "5", value: 9 },
    ]);
    expect(resultBars(question({ "4": "<5", "5": 9 }))).toBeNull();
    expect(resultBars(question())).toBeNull();
  });
});
