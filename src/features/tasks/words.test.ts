import { describe, expect, it } from "vitest";

import {
  HANDOVER_DRAFT,
  PREFILL,
  TASK,
  TASK_OVERDUE,
  ZONE,
} from "./testing/tasks";
import {
  MAX_HANDOVER_ITEMS,
  buildHandoverChanges,
  buildHandoverInput,
  buildTaskChanges,
  buildTaskInput,
  canAcknowledge,
  canEditHandover,
  defaultShift,
  emptyHandoverForm,
  emptyItem,
  emptyTaskForm,
  handoverFormFrom,
  handoverProblem,
  itemFromPrefill,
  mergePrefill,
  taskFormFrom,
  taskProblem,
} from "./words";

const NOW = Date.parse("2026-12-08T10:00:00Z");

describe("taskProblem", () => {
  const f = { ...emptyTaskForm(), title: "Call her" };

  it("needs a title, and not one longer than the server takes", () => {
    expect(
      taskProblem({ ...f, title: "   " }, ZONE, { dueChanged: true, now: NOW })
    ).toMatch(/title/);
    expect(
      taskProblem({ ...f, title: "x".repeat(201) }, ZONE, {
        dueChanged: true,
        now: NOW,
      })
    ).toMatch(/at most 200/);
    expect(taskProblem(f, ZONE, { dueChanged: true, now: NOW })).toBeNull();
  });

  it("allows a due time up to five minutes back, as the server does, and no more", () => {
    // 15:00 on the branch's clock is 10:00 UTC, which is "now".
    const at = (time: string) =>
      taskProblem({ ...f, due: `2026-12-08T${time}` }, ZONE, {
        dueChanged: true,
        now: NOW,
      });
    expect(at("15:00")).toBeNull();
    expect(at("14:55")).toBeNull();
    expect(at("14:54")).toMatch(/cannot be in the past/);
  });

  it("does not hold an old due time against an edit that left it alone", () => {
    expect(
      taskProblem({ ...f, due: "2020-01-01T09:00" }, ZONE, {
        dueChanged: false,
        now: NOW,
      })
    ).toBeNull();
  });

  it("refuses details past the server's limit", () => {
    expect(
      taskProblem({ ...f, detail: "x".repeat(2001) }, ZONE, {
        dueChanged: false,
        now: NOW,
      })
    ).toMatch(/at most 2000/);
  });
});

describe("buildTaskInput", () => {
  it("sends the title and priority only when nothing else was filled in", () => {
    expect(
      buildTaskInput({ ...emptyTaskForm(), title: "  Call her " }, ZONE)
    ).toEqual({ title: "Call her", priority: "routine" });
  });

  it("converts the due time from the branch's clock and carries the patient, branch and assignee", () => {
    const f = {
      ...emptyTaskForm(),
      title: "Call her",
      detail: " later ",
      priority: "soon" as const,
      due: "2099-02-03T09:30",
      assignedTo: "st2",
      locationId: "loc1",
      patient: { id: "p1", name: "Ayesha Bibi" },
    };
    expect(buildTaskInput(f, ZONE)).toEqual({
      title: "Call her",
      detail: "later",
      priority: "soon",
      due_at: "2099-02-03T04:30:00.000Z",
      assigned_to: "st2",
      patient: "p1",
      location: "loc1",
    });
  });
});

describe("buildTaskChanges", () => {
  const same = () => taskFormFrom(TASK, ZONE);

  it("is empty when nothing changed", () => {
    expect(buildTaskChanges(same(), TASK, ZONE)).toEqual({});
  });

  it("names only what changed, and clears with null", () => {
    expect(
      buildTaskChanges(
        { ...same(), priority: "soon", due: "", assignedTo: "" },
        TASK,
        ZONE
      )
    ).toEqual({
      priority: "soon",
      due_at: null,
      assigned_to: null,
    });
  });

  it("leaves an old due time out of the request when it was not touched", () => {
    const f = { ...taskFormFrom(TASK_OVERDUE, ZONE), title: "New title" };
    expect(buildTaskChanges(f, TASK_OVERDUE, ZONE)).toEqual({
      title: "New title",
    });
  });

  it("ignores trailing spaces", () => {
    expect(
      buildTaskChanges(
        { ...same(), title: "Repeat her blood pressure  " },
        TASK,
        ZONE
      )
    ).toEqual({});
  });
});

describe("handover forms", () => {
  const form = () => ({
    ...emptyHandoverForm(ZONE, "loc1", NOW),
    shiftStart: "2026-12-08T07:00",
    shiftEnd: "2026-12-08T15:00",
  });
  const item = (over = {}) => ({
    ...emptyItem({ id: "p1", name: "Ayesha Bibi" }),
    situation: "Stable.",
    ...over,
  });

  it("starts a shift as the last eight hours on the branch's clock", () => {
    expect(defaultShift(ZONE, NOW)).toEqual({
      shiftStart: "2026-12-08T07:00",
      shiftEnd: "2026-12-08T15:00",
    });
  });

  it("is valid with no patients at all: a quiet shift is still handed over", () => {
    expect(
      handoverProblem(form(), ZONE, { creating: true, now: NOW })
    ).toBeNull();
  });

  it("needs a branch to create, but not to change a draft", () => {
    const noBranch = { ...form(), locationId: "" };
    expect(
      handoverProblem(noBranch, ZONE, { creating: true, now: NOW })
    ).toMatch(/Choose the branch/);
    expect(
      handoverProblem(noBranch, ZONE, { creating: false, now: NOW })
    ).toBeNull();
  });

  it("checks the shift's length and end", () => {
    const at = (a: string, b: string) =>
      handoverProblem({ ...form(), shiftStart: a, shiftEnd: b }, ZONE, {
        creating: true,
        now: NOW,
      });
    expect(at("2026-12-08T15:00", "2026-12-08T15:00")).toMatch(
      /must end after it starts/
    );
    expect(at("2026-12-07T10:00", "2026-12-08T15:00")).toMatch(
      /at most 24 hours/
    );
    expect(at("2026-12-08T07:00", "2026-12-08T15:00")).toBeNull();
    // More than a day ahead of now.
    expect(at("2026-12-09T20:00", "2026-12-09T22:00")).toMatch(
      /more than a day from now/
    );
    expect(at("", "2026-12-08T15:00")).toMatch(/Enter when the shift/);
  });

  it("wants each patient to carry some words, naming the one who does not", () => {
    const f = {
      ...form(),
      items: [
        item(),
        item({ patientId: "p2", patientName: "Mariam Noor", situation: "  " }),
      ],
    };
    expect(handoverProblem(f, ZONE, { creating: true, now: NOW })).toMatch(
      /Mariam Noor: write at least one/
    );
  });

  it("holds at most 200 patients", () => {
    const f = {
      ...form(),
      items: Array.from({ length: MAX_HANDOVER_ITEMS + 1 }, (_, n) =>
        item({ patientId: `p${n}` })
      ),
    };
    expect(handoverProblem(f, ZONE, { creating: true, now: NOW })).toMatch(
      /at most 200/
    );
  });

  it("builds the request: UTC shift, recipient and note only when given, items with their task ids", () => {
    const f = {
      ...form(),
      toStaff: "st2",
      note: " busy ",
      items: [itemFromPrefill(PREFILL.items[0])],
    };
    expect(buildHandoverInput(f, ZONE)).toEqual({
      location: "loc1",
      shift_start: "2026-12-08T02:00:00.000Z",
      shift_end: "2026-12-08T10:00:00.000Z",
      to_staff: "st2",
      note: "busy",
      items: [
        {
          patient: "p1",
          situation: PREFILL.items[0].situation,
          background: PREFILL.items[0].background,
          assessment: PREFILL.items[0].assessment,
          recommendation: PREFILL.items[0].recommendation,
          task_ids: ["t1"],
        },
      ],
    });
    expect(buildHandoverInput(form(), ZONE)).toEqual({
      location: "loc1",
      shift_start: "2026-12-08T02:00:00.000Z",
      shift_end: "2026-12-08T10:00:00.000Z",
    });
  });

  it("changes only what changed in a draft, and the whole patient list when any part of it did", () => {
    const same = handoverFormFrom(HANDOVER_DRAFT, ZONE);
    expect(buildHandoverChanges(same, HANDOVER_DRAFT, ZONE)).toEqual({});
    expect(
      buildHandoverChanges({ ...same, note: "New." }, HANDOVER_DRAFT, ZONE)
    ).toEqual({ note: "New." });
    expect(
      buildHandoverChanges({ ...same, toStaff: "" }, HANDOVER_DRAFT, ZONE)
    ).toEqual({ to_staff: null });
    const edited = {
      ...same,
      items: [{ ...same.items[0], recommendation: "Repeat at 14:00." }],
    };
    expect(
      buildHandoverChanges(edited, HANDOVER_DRAFT, ZONE).items
    ).toHaveLength(1);
    expect(
      buildHandoverChanges({ ...same, items: [] }, HANDOVER_DRAFT, ZONE)
    ).toEqual({ items: [] });
  });
});

describe("mergePrefill", () => {
  it("adds only patients who are not on the list yet, and leaves what was written alone", () => {
    const mine = [
      { ...itemFromPrefill(PREFILL.items[0]), recommendation: "My own words." },
    ];
    const merged = mergePrefill(mine, PREFILL.items);
    expect(merged.map((i) => i.patientId)).toEqual(["p1", "p2"]);
    expect(merged[0].recommendation).toBe("My own words.");
    expect(merged[0].why).toEqual(["live_alert", "open_task"]);
  });

  it("never grows past what a handover can hold", () => {
    const many = Array.from({ length: MAX_HANDOVER_ITEMS }, (_, n) => ({
      ...emptyItem({ id: `x${n}`, name: "X" }),
      situation: "s",
    }));
    expect(mergePrefill(many, PREFILL.items)).toHaveLength(MAX_HANDOVER_ITEMS);
  });
});

describe("who may do what", () => {
  const ME = { staff_id: "st1" };
  const HUMA = { staff_id: "st2" };

  it("only the author edits a draft", () => {
    expect(canEditHandover({ status: "draft", from_staff: ME }, "st1")).toBe(
      true
    );
    expect(canEditHandover({ status: "draft", from_staff: ME }, "st2")).toBe(
      false
    );
    expect(canEditHandover({ status: "draft", from_staff: ME }, null)).toBe(
      false
    );
    expect(
      canEditHandover({ status: "submitted", from_staff: ME }, "st1")
    ).toBe(false);
  });

  it("a handover addressed to someone is acknowledged by them alone", () => {
    const h = { status: "submitted" as const, from_staff: ME, to_staff: HUMA };
    expect(canAcknowledge(h, "st2")).toBe(true);
    expect(canAcknowledge(h, "st3")).toBe(false);
    expect(canAcknowledge(h, "st1")).toBe(false);
    expect(canAcknowledge(h, null)).toBe(false);
  });

  it("an open handover is read by anyone but its author, and only once submitted", () => {
    const open = {
      status: "submitted" as const,
      from_staff: ME,
      to_staff: null,
    };
    expect(canAcknowledge(open, "st2")).toBe(true);
    expect(canAcknowledge(open, "st1")).toBe(false);
    expect(canAcknowledge(open, null)).toBe(true);
    expect(canAcknowledge({ ...open, status: "draft" }, "st2")).toBe(false);
    expect(canAcknowledge({ ...open, status: "acknowledged" }, "st2")).toBe(
      false
    );
  });
});
