import { describe, expect, it } from "vitest";

import { ApiError } from "@/core/api/request";

import { GDM, IFA, PNC, TD } from "./testing/reminders";
import type { ReminderAction } from "./types";
import {
  ACTIONS,
  MAX_DOSE,
  NOTE_MAX,
  STATE_BADGE,
  STATE_LABEL,
  actionProblem,
  actionSummary,
  buildActionInput,
  buildTaskInput,
  canMakeTask,
  emptyActionForm,
  emptyTaskForm,
  isFeatureOff,
  taskProblem,
  windowText,
} from "./words";

const TODAY = "2026-12-08";
const done = (over: Partial<ReminderAction> = {}): ReminderAction => ({
  id: "a",
  code: "x",
  action: "done",
  done_on: null,
  deferred_until: null,
  dose_number: null,
  next_due_on: null,
  lab_result_id: null,
  note: "",
  recorded_by: null,
  created_at: "2026-12-01T05:00:00Z",
  ...over,
});
const form = (over: Partial<ReturnType<typeof emptyActionForm>> = {}) => ({
  ...emptyActionForm(),
  ...over,
});

describe("the state words", () => {
  it("name and colour every state the server can send, and say 'declined' as hers", () => {
    const states = Object.keys(STATE_LABEL);
    expect(states).toHaveLength(11);
    expect(Object.keys(STATE_BADGE).sort()).toEqual([...states].sort());
    expect(STATE_LABEL.declined).toBe("Declined by her");
    expect(STATE_LABEL.unknown).toBe("No due date to work from");
  });

  it("shows only a missed reminder as high, an overdue one as medium and a closed one as calm", () => {
    expect(STATE_BADGE.missed).toBe("mc-badge-high");
    expect(STATE_BADGE.overdue).toBe("mc-badge-medium");
    expect(STATE_BADGE.done).toBe("mc-badge-stable");
    expect(STATE_BADGE.declined).toBe("mc-badge-neutral");
  });

  it("offers the four answers a clinician may record", () => {
    expect(ACTIONS.map((a) => a.value)).toEqual([
      "done",
      "not_indicated",
      "declined",
      "deferred",
    ]);
  });
});

describe("windowText", () => {
  it("gives the weeks and the dates", () => {
    expect(windowText(GDM.window)).toBe(
      "24 weeks to 28 weeks 6 days (2 Nov 2026 to 12 Dec 2026)"
    );
  });
  it("says 'From' when the window never closes, and 'on' when it has no end date", () => {
    expect(
      windowText({
        from: "14 days",
        until: null,
        from_date: null,
        until_date: null,
        after_window: null,
      })
    ).toBe("From 14 days");
    expect(
      windowText({
        from: "14 days",
        until: null,
        from_date: "2026-12-01",
        until_date: null,
        after_window: null,
      })
    ).toBe("From 14 days (1 Dec 2026 on)");
  });
  it("is nothing when there is no window", () => {
    expect(windowText(null)).toBeNull();
  });
});

describe("actionSummary", () => {
  it("says a dose, its date and the next dose", () => {
    expect(
      actionSummary(
        done({
          done_on: "2026-12-01",
          dose_number: 1,
          next_due_on: "2027-01-05",
          note: "Left arm.",
        })
      )
    ).toBe("Done on 1 Dec 2026, dose 1, next dose 5 Jan 2027: Left arm.");
  });
  it("copes with a done record that has no date, and counts dose 0 as a dose", () => {
    expect(actionSummary(done())).toBe("Done");
    expect(actionSummary(done({ dose_number: 0 }))).toBe("Done, dose 0");
  });
  it("says until when a deferral runs", () => {
    expect(
      actionSummary(done({ action: "deferred", deferred_until: "2026-12-20" }))
    ).toBe("Deferred until 20 Dec 2026");
    expect(actionSummary(done({ action: "deferred" }))).toBe("Deferred");
  });
  it("names 'not indicated' and 'declined' and keeps their note", () => {
    expect(
      actionSummary(done({ action: "not_indicated", note: "No risk factor." }))
    ).toBe("Not indicated: No risk factor.");
    expect(actionSummary(done({ action: "declined" }))).toBe("Declined by her");
  });
});

describe("canMakeTask", () => {
  it("is for a reminder that can be recorded on and has no open task", () => {
    expect(canMakeTask(GDM)).toBe(true);
    expect(canMakeTask(IFA)).toBe(false);
    expect(canMakeTask(PNC)).toBe(false);
    expect(canMakeTask({ ...TD, open_task: null })).toBe(true);
  });
});

describe("isFeatureOff", () => {
  it("is only the server's switch-off refusal", () => {
    expect(isFeatureOff(new ApiError("No.", 403, "feature_disabled"))).toBe(
      true
    );
    expect(isFeatureOff(new ApiError("No.", 403, "forbidden"))).toBe(false);
    expect(isFeatureOff(new Error("feature_disabled"))).toBe(false);
  });
});

describe("actionProblem", () => {
  it("accepts a plain 'done', today's date and yesterday's", () => {
    expect(actionProblem(form(), "ifa_counselling", TODAY)).toBeNull();
    expect(
      actionProblem(form({ doneOn: TODAY }), "ifa_counselling", TODAY)
    ).toBeNull();
    expect(
      actionProblem(form({ doneOn: "2026-12-07" }), "ifa_counselling", TODAY)
    ).toBeNull();
  });
  it("refuses a date after today", () => {
    expect(
      actionProblem(form({ doneOn: "2026-12-09" }), "ifa_counselling", TODAY)
    ).toMatch(/future/);
  });
  it("allows a note of exactly the limit and refuses one over", () => {
    expect(
      actionProblem(
        form({ note: "a".repeat(NOTE_MAX) }),
        "ifa_counselling",
        TODAY
      )
    ).toBeNull();
    expect(
      actionProblem(
        form({ note: "a".repeat(NOTE_MAX + 1) }),
        "ifa_counselling",
        TODAY
      )
    ).toMatch(/at most 1000/);
  });
  it("needs a whole dose from 1 to the series' last for tetanus, and only for tetanus", () => {
    for (const ok of ["1", "5"])
      expect(
        actionProblem(form({ dose: ok }), "td_vaccination", TODAY)
      ).toBeNull();
    for (const bad of ["", " ", "0", String(MAX_DOSE + 1), "1.5", "x", "-1"])
      expect(
        actionProblem(form({ dose: bad }), "td_vaccination", TODAY)
      ).toMatch(/Say which dose/);
    expect(actionProblem(form({ dose: "9" }), "gdm_screen", TODAY)).toBeNull();
  });
  it("wants the next dose after the one given, or after today when no date was entered", () => {
    const f = { dose: "1" };
    expect(
      actionProblem(
        form({ ...f, doneOn: "2026-12-01", nextDue: "2026-12-02" }),
        "td_vaccination",
        TODAY
      )
    ).toBeNull();
    expect(
      actionProblem(
        form({ ...f, doneOn: "2026-12-01", nextDue: "2026-12-01" }),
        "td_vaccination",
        TODAY
      )
    ).toMatch(/next dose/);
    expect(
      actionProblem(form({ ...f, nextDue: TODAY }), "td_vaccination", TODAY)
    ).toMatch(/next dose/);
    expect(
      actionProblem(
        form({ ...f, nextDue: "2026-12-09" }),
        "td_vaccination",
        TODAY
      )
    ).toBeNull();
  });
  it("needs a deferral to end after today", () => {
    expect(
      actionProblem(form({ action: "deferred" }), "ifa_counselling", TODAY)
    ).toMatch(/until when/);
    expect(
      actionProblem(
        form({ action: "deferred", deferredUntil: TODAY }),
        "ifa_counselling",
        TODAY
      )
    ).toMatch(/future/);
    expect(
      actionProblem(
        form({ action: "deferred", deferredUntil: "2026-12-09" }),
        "ifa_counselling",
        TODAY
      )
    ).toBeNull();
  });
  it("needs a reason for 'not indicated' that is more than spaces", () => {
    expect(
      actionProblem(form({ action: "not_indicated" }), "aspirin_review", TODAY)
    ).toMatch(/why/);
    expect(
      actionProblem(
        form({ action: "not_indicated", note: "   " }),
        "aspirin_review",
        TODAY
      )
    ).toMatch(/why/);
    expect(
      actionProblem(
        form({ action: "not_indicated", note: "No factor." }),
        "aspirin_review",
        TODAY
      )
    ).toBeNull();
  });
  it("lets 'declined' stand without a note, and ignores a stale dose typed for 'done'", () => {
    expect(
      actionProblem(form({ action: "declined" }), "td_vaccination", TODAY)
    ).toBeNull();
    expect(
      actionProblem(
        form({ action: "declined", dose: "9", doneOn: "2030-01-01" }),
        "td_vaccination",
        TODAY
      )
    ).toBeNull();
  });
});

describe("buildActionInput", () => {
  it("sends only the action when nothing else was entered", () => {
    expect(buildActionInput(form(), "ifa_counselling")).toEqual({
      action: "done",
    });
  });
  it("sends the dose as a number, with the date and the next dose, for tetanus only", () => {
    const f = form({
      doneOn: "2026-12-01",
      dose: "2",
      nextDue: "2027-01-05",
      lab: "lab1",
    });
    expect(buildActionInput(f, "td_vaccination")).toEqual({
      action: "done",
      done_on: "2026-12-01",
      dose_number: 2,
      next_due_on: "2027-01-05",
    });
    expect(buildActionInput(f, "gdm_screen")).toEqual({
      action: "done",
      done_on: "2026-12-01",
      lab_result: "lab1",
    });
    expect(buildActionInput(f, "aspirin_review")).toEqual({
      action: "done",
      done_on: "2026-12-01",
    });
  });
  it("sends a deferral's date and nothing that belongs to 'done'", () => {
    const f = form({
      action: "deferred",
      deferredUntil: "2026-12-20",
      doneOn: "2026-12-01",
      dose: "2",
      lab: "lab1",
    });
    expect(buildActionInput(f, "td_vaccination")).toEqual({
      action: "deferred",
      deferred_until: "2026-12-20",
    });
  });
  it("sends no deferral date with any other answer", () => {
    expect(
      buildActionInput(
        form({ action: "declined", deferredUntil: "2026-12-20" }),
        "td_vaccination"
      )
    ).toEqual({
      action: "declined",
    });
  });
  it("trims the note and leaves it out when it is only spaces", () => {
    expect(
      buildActionInput(form({ note: "  hello  " }), "ifa_counselling")
    ).toEqual({ action: "done", note: "hello" });
    expect(buildActionInput(form({ note: "   " }), "ifa_counselling")).toEqual({
      action: "done",
    });
  });
});

describe("the task form", () => {
  const NOW = Date.UTC(2026, 11, 8, 6, 0, 0);
  const zone = "Asia/Karachi";

  it("accepts an empty form, and a due time up to five minutes behind a slow clock", () => {
    expect(taskProblem(emptyTaskForm(), zone, NOW)).toBeNull();
    // 11:00 on the hospital's clock is 06:00 UTC: exactly now.
    expect(
      taskProblem({ ...emptyTaskForm(), due: "2026-12-08T11:00" }, zone, NOW)
    ).toBeNull();
    expect(
      taskProblem({ ...emptyTaskForm(), due: "2026-12-08T10:56" }, zone, NOW)
    ).toBeNull();
  });
  it("refuses a due time further past than that", () => {
    expect(
      taskProblem({ ...emptyTaskForm(), due: "2026-12-08T10:54" }, zone, NOW)
    ).toMatch(/cannot be in the past/);
  });
  it("refuses a due time that is not a date and a time", () => {
    expect(
      taskProblem({ ...emptyTaskForm(), due: "tomorrow" }, zone, NOW)
    ).toMatch(/date and a time/);
  });
  it("allows details of exactly the limit and refuses one more", () => {
    expect(
      taskProblem({ ...emptyTaskForm(), detail: "a".repeat(2000) }, zone, NOW)
    ).toBeNull();
    expect(
      taskProblem({ ...emptyTaskForm(), detail: "a".repeat(2001) }, zone, NOW)
    ).toMatch(/at most 2000/);
  });
  it("builds only what was chosen, converting the due time from the hospital's clock", () => {
    expect(buildTaskInput(emptyTaskForm(), zone)).toEqual({
      priority: "routine",
    });
    expect(
      buildTaskInput(
        {
          detail: "  Soon.  ",
          priority: "urgent",
          due: "2099-02-03T09:30",
          assignedTo: "st2",
        },
        zone
      )
    ).toEqual({
      priority: "urgent",
      detail: "Soon.",
      due_at: "2099-02-03T04:30:00.000Z",
      assigned_to: "st2",
    });
    expect(buildTaskInput({ ...emptyTaskForm(), detail: "   " }, zone)).toEqual(
      { priority: "routine" }
    );
  });
});
