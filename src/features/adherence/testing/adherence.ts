import type { ExerciseLogs, Schedule, Timeline } from "../types";

export const SCHEDULE: Schedule = {
  id: "sc1",
  medication_id: "m1",
  medication: "Folic acid 5 mg",
  pregnancy_id: "pg1",
  times: ["08:00", "20:00"],
  start_date: "2026-12-01",
  end_date: null,
  is_active: true,
  created_at: "2026-12-01T08:00:00Z",
  updated_at: "2026-12-01T08:00:00Z",
};

export const TIMELINE: Timeline = {
  pregnancy_id: "pg1",
  from: "2026-12-05",
  to: "2026-12-08",
  today: "2026-12-08",
  counts: { taken: 3, skipped: 1, missed: 1, pending: 1 },
  adherence_pct: 60,
  missed_flag: null,
  days: [
    {
      date: "2026-12-07",
      summary: "missed",
      doses: [
        {
          id: "d1",
          medication_id: "m1",
          medication: "Folic acid 5 mg",
          slot: "08:00",
          status: "taken",
          confirmed_at: "2026-12-07T04:00:00Z",
        },
        {
          id: "d2",
          medication_id: "m1",
          medication: "Folic acid 5 mg",
          slot: "20:00",
          status: "missed",
          confirmed_at: null,
        },
      ],
    },
    { date: "2026-12-06", summary: "none", doses: [] },
    {
      date: "2026-12-08",
      summary: "pending",
      doses: [
        {
          id: "d3",
          medication_id: "m1",
          medication: "Folic acid 5 mg",
          slot: "08:00",
          status: "pending",
          confirmed_at: null,
        },
      ],
    },
  ],
  schedules: [SCHEDULE],
};

/** A current care plan with two medicines, only the first of which has reminders. */
export const PLAN = {
  care_plan: {
    id: "cp1",
    medications: [
      {
        id: "m1",
        text: "Folic acid 5 mg",
        added_by: "Dr Sana",
        created_at: "2026-12-01T08:00:00Z",
      },
      {
        id: "m2",
        text: "Iron 60 mg",
        added_by: "Dr Sana",
        created_at: "2026-12-01T08:00:00Z",
      },
    ],
  },
  preparing: false,
  update_pending: false,
  status_message: null,
};

export const EXERCISE: ExerciseLogs = {
  pregnancy_id: "pg1",
  from: "2026-11-25",
  to: "2026-12-08",
  days_with_exercise: 2,
  logs: [
    {
      id: "e1",
      item_key: "walk",
      label: "Walk for 30 minutes",
      date: "2026-12-07",
      done: true,
      care_plan_id: "cp1",
      updated_at: "2026-12-07T10:00:00Z",
    },
    {
      id: "e2",
      item_key: "stretch",
      label: "Gentle stretching",
      date: "2026-12-06",
      done: false,
      care_plan_id: "cp1",
      updated_at: "2026-12-06T10:00:00Z",
    },
  ],
};
