"use client";

import { useSearchParams } from "next/navigation";

import { TasksBoard } from "@/features/tasks/components/TasksBoard";
import { usePageTitle } from "@/hooks/usePageTitle";

import { usePortal } from "../portal";

export default function TasksPage() {
  usePageTitle("Tasks");
  const { user, org } = usePortal();
  // A notification about a handover opens the second tab.
  const tab =
    useSearchParams().get("tab") === "handovers" ? "handovers" : "tasks";
  return (
    <TasksBoard
      key={tab}
      myStaffId={user.staff_id}
      hospitalZone={org.timezone || null}
      initialTab={tab}
    />
  );
}
