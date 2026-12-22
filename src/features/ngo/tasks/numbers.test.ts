import { describe, expect, it } from "vitest";

import { taskBars, workload } from "./numbers";
import { dueKey } from "./taskLook";
import type { NgoTask } from "./types";

const NOW = new Date(2026, 11, 22, 10).getTime();
const at = (day: number, hour = 9) =>
  new Date(2026, 11, day, hour).toISOString();

const task = (over: Partial<NgoTask>) =>
  ({
    status: "open",
    type: "band_offline",
    type_label: "Band offline",
    due_at: null,
    is_overdue: false,
    assigned_to: null,
    ...over,
  }) as NgoTask;

describe("tasks by due date", () => {
  it("puts each task in one group, counted in calendar days", () => {
    expect(dueKey(task({ due_at: at(20), is_overdue: true }), NOW)).toBe(
      "overdue"
    );
    expect(dueKey(task({ due_at: at(22, 23) }), NOW)).toBe("today");
    expect(dueKey(task({ due_at: at(23, 1) }), NOW)).toBe("tomorrow");
    expect(dueKey(task({ due_at: at(29) }), NOW)).toBe("week");
    expect(dueKey(task({ due_at: at(30) }), NOW)).toBe("later");
    expect(dueKey(task({}), NOW)).toBe("none");
  });

  it("counts only work that is still open", () => {
    const bars = taskBars(
      [
        task({ due_at: at(22), status: "in_progress" }),
        task({ due_at: at(22), status: "done" }),
      ],
      "due",
      NOW
    );
    const today = bars.find((b) => b.key === "today")!;
    expect(today.parts).toEqual([
      { key: "overdue", value: 0 },
      { key: "in_progress", value: 1 },
      { key: "open", value: 0 },
    ]);
  });
});

describe("who has how much to do", () => {
  it("lists what nobody has taken first, then the busiest person", () => {
    const sana = { id: "u1", name: "Sana Iqbal" };
    const zara = { id: "u2", name: "Zara Ahmed" };
    const rows = workload([
      task({ assigned_to: sana }),
      task({ assigned_to: zara, is_overdue: true }),
      task({ assigned_to: zara }),
      task({}),
      task({ assigned_to: sana, status: "done" }),
    ]);
    expect(rows.map((r) => [r.name, r.open, r.overdue])).toEqual([
      ["Nobody yet", 1, 0],
      ["Zara Ahmed", 2, 1],
      ["Sana Iqbal", 1, 0],
    ]);
  });
});
