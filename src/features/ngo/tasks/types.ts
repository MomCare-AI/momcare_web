export type TaskStatus = "open" | "in_progress" | "done" | "cancelled";

/** One coordinator task, as `GET /api/ngo/tasks/` sends it. */
export interface NgoTask {
  id: string;
  type: string;
  type_label: string;
  title: string;
  detail: string;
  status: TaskStatus;
  due_at: string | null;
  is_overdue: boolean;
  band_id: string | null;
  band_serial: string | null;
  community_member: { id: string; name: string } | null;
  supply_item: { id: string; name: string; unit: string } | null;
  training_record: {
    id: string;
    course: string;
    holder: string;
    expires_on: string | null;
  } | null;
  assigned_to: { id: string; name: string } | null;
  completed_at: string | null;
  resolution_note: string;
  created_at: string;
}

export type TaskFilter = "open" | "mine" | "unassigned" | "overdue" | "all";
