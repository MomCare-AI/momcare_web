import type { Instruction } from "../types";

export const SENT: Instruction = {
  id: "i1",
  pregnancy_id: "pg1",
  category: "care_advice",
  category_display: "Care advice",
  text: "Rest with your feet up for an hour after lunch.",
  created_by_name: "Dr Sana Malik",
  created_at: "2026-12-06T09:00:00Z",
  read_at: null,
  is_active: true,
  deactivated_at: null,
};

export const READ: Instruction = {
  ...SENT,
  id: "i2",
  category: "diet_note",
  category_display: "Diet note",
  text: "Take iron tablets with orange juice.",
  read_at: "2026-12-06T12:30:00Z",
};

export const WITHDRAWN: Instruction = {
  ...SENT,
  id: "i3",
  text: "Walk for forty minutes daily.",
  is_active: false,
  deactivated_at: "2026-12-07T08:00:00Z",
};
