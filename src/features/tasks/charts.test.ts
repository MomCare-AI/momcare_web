import { describe, expect, it } from "vitest";

import {
  dueBars,
  dueKey,
  dueNext,
  handoverDays,
  personBars,
  priorityShare,
} from "./charts";
import type { HandoverSummary, Task } from "./types";

const ZONE = "Asia/Karachi";
/** Tue 22 Dec 2026, 21:00 UTC: already Wed 23 Dec, 02:00 in Karachi. */
const NOW = Date.UTC(2026, 11, 22, 21, 0);

const task = (over: Partial<Task>) =>
  ({ priority: "routine", due_at: null, assigned_to: null, ...over }) as Task;
const values = (bar: { parts: { key: string; value: number }[] }) =>
  Object.fromEntries(bar.parts.map((p) => [p.key, p.value]));

describe("the task charts", () => {
  it("places a task by the branch's calendar day, not the browser's", () => {
    expect(dueKey({ due_at: "2026-12-23T03:00:00Z" }, ZONE, NOW)).toBe("0");
    expect(dueKey({ due_at: "2026-12-22T10:00:00Z" }, ZONE, NOW)).toBe(
      "before"
    );
    expect(dueKey({ due_at: "2026-12-29T03:00:00Z" }, ZONE, NOW)).toBe("6");
    expect(dueKey({ due_at: "2026-12-30T03:00:00Z" }, ZONE, NOW)).toBe("later");
    expect(dueKey({ due_at: null }, ZONE, NOW)).toBe("none");
  });

  it("counts every task in exactly one bar, split by priority", () => {
    const bars = dueBars(
      [
        task({ due_at: "2026-12-23T03:00:00Z", priority: "urgent" }),
        task({ due_at: "2026-12-23T05:00:00Z" }),
        task({ due_at: "2027-01-20T05:00:00Z", priority: "soon" }),
        task({}),
      ],
      () => ZONE,
      ZONE,
      NOW
    );
    expect(bars.map((b) => b.label)).toEqual([
      "Past",
      "Today",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
      "Mon",
      "Tue",
      "Later",
      "None",
    ]);
    expect(values(bars[1])).toEqual({ routine: 1, soon: 0, urgent: 1 });
    expect(bars.flatMap((b) => b.parts).reduce((n, p) => n + p.value, 0)).toBe(
      4
    );
  });

  it("puts whoever has the most tasks first and names the ones nobody has", () => {
    const huma = { staff_id: "st2", user_id: "u2", name: "Nurse Huma" };
    const bars = personBars([
      task({}),
      task({ assigned_to: huma } as Partial<Task>),
      task({ assigned_to: huma } as Partial<Task>),
    ]);
    expect(bars.map((b) => b.label)).toEqual(["Nurse Huma", "Nobody"]);
  });

  it("names the open tasks due soonest, the overdue ones first", () => {
    const rows = [
      task({ id: "later", status: "open", due_at: "2026-12-25T09:00:00Z" }),
      task({ id: "none", status: "open" }),
      task({ id: "late", status: "open", due_at: "2026-12-20T09:00:00Z" }),
      task({ id: "done", status: "done", due_at: "2026-12-19T09:00:00Z" }),
      task({ id: "soon", status: "open", due_at: "2026-12-23T09:00:00Z" }),
    ];
    expect(dueNext(rows, 2).map((t) => t.id)).toEqual(["late", "soon"]);
    expect(dueNext([task({ status: "open" })], 2)).toEqual([]);
  });

  it("lists priorities with the most urgent first", () => {
    expect(
      priorityShare([task({ priority: "urgent" }), task({})]).map((x) => [
        x.key,
        x.value,
      ])
    ).toEqual([
      ["urgent", 1],
      ["soon", 0],
      ["routine", 1],
    ]);
  });

  it("counts the patients, not the shifts, on the day the shift ended", () => {
    const handover = (over: Partial<HandoverSummary>) =>
      ({ item_count: 1, status: "submitted", ...over }) as HandoverSummary;
    const bars = handoverDays(
      [
        handover({ shift_end: "2026-12-22T22:00:00Z", item_count: 3 }),
        handover({ shift_end: "2026-12-22T09:00:00Z", status: "draft" }),
        handover({ shift_end: "2026-11-01T09:00:00Z", item_count: 9 }),
      ],
      ZONE,
      7,
      NOW
    );
    expect(bars).toHaveLength(7);
    expect(values(bars[6])).toEqual({
      acknowledged: 0,
      submitted: 3,
      draft: 0,
    });
    expect(values(bars[5])).toEqual({
      acknowledged: 0,
      submitted: 0,
      draft: 1,
    });
  });
});
