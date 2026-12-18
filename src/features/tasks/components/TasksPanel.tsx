"use client";

import { ListChecks, Plus } from "lucide-react";
import { useState } from "react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useTasks } from "../hooks";
import type { Task, TaskFilters } from "../types";
import { FEATURE_OFF_TEXT, PRIORITIES, isFeatureOff } from "../words";
import { TaskActionModal } from "./TaskActionModal";
import { TaskFormModal } from "./TaskFormModal";
import { TaskRow } from "./TaskRow";
import { SelectField } from "@/shared/ui/SelectField";

const STATUSES: { value: TaskFilters["status"]; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
  { value: "cancelled", label: "Cancelled" },
  { value: "", label: "Every status" },
];

const DUES: { value: TaskFilters["due"]; label: string }[] = [
  { value: "", label: "Any due time" },
  { value: "overdue", label: "Overdue" },
  { value: "today", label: "Due today" },
  { value: "upcoming", label: "Due later" },
  { value: "none", label: "No due time" },
];

/** The care team's to-do list: yours or everyone's, open first, most urgent first. */
export function TasksPanel({
  hospitalZone,
  canAssignToMe,
}: {
  hospitalZone: string | null;
  canAssignToMe: boolean;
}) {
  const [filters, setFilters] = useState<TaskFilters>({
    assigned: canAssignToMe ? "me" : "all",
    status: "open",
    priority: "",
    due: "",
    page: 1,
  });
  const [form, setForm] = useState<{ task?: Task } | null>(null);
  const [closing, setClosing] = useState<{
    task: Task;
    mode: "complete" | "cancel";
  } | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const tasks = useTasks(filters);
  const locations = useLocations();
  const zoneOf = (t: Task) =>
    (locations.data?.results ?? []).find((l) => l.id === t.location?.id)
      ?.timezone || hospitalZone;
  const filter = <K extends keyof TaskFilters>(k: K, v: TaskFilters[K]) =>
    setFilters((p) => ({ ...p, [k]: v, page: 1 }));

  if (isFeatureOff(tasks.error))
    return <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>;

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-end gap-2.5">
        <div>
          <label className="mc-label" htmlFor="tasks-whose">
            Whose tasks
          </label>
          <SelectField
            id="tasks-whose"
            className="mc-input"
            value={filters.assigned}
            onChange={(e) =>
              filter("assigned", e.target.value as TaskFilters["assigned"])
            }
          >
            {canAssignToMe && <option value="me">Assigned to me</option>}
            <option value="all">Everyone&apos;s</option>
          </SelectField>
        </div>
        <div>
          <label className="mc-label" htmlFor="tasks-status">
            Status
          </label>
          <SelectField
            id="tasks-status"
            className="mc-input"
            value={filters.status}
            onChange={(e) =>
              filter("status", e.target.value as TaskFilters["status"])
            }
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div>
          <label className="mc-label" htmlFor="tasks-priority">
            Priority
          </label>
          <SelectField
            id="tasks-priority"
            className="mc-input"
            value={filters.priority}
            onChange={(e) =>
              filter("priority", e.target.value as TaskFilters["priority"])
            }
          >
            <option value="">Any priority</option>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div>
          <label className="mc-label" htmlFor="tasks-due">
            Due
          </label>
          <SelectField
            id="tasks-due"
            className="mc-input"
            value={filters.due}
            onChange={(e) =>
              filter("due", e.target.value as TaskFilters["due"])
            }
          >
            {DUES.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <button type="button" className="mc-btn" onClick={() => setForm({})}>
            <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
            New task
          </button>
        </div>
      </div>

      {saved && (
        <p className="mc-alert mc-alert-success" role="status">
          {saved}
        </p>
      )}

      {tasks.isPending ? (
        <RowSkeleton count={4} />
      ) : tasks.isError ? (
        <p className="mc-alert mc-alert-error" role="alert">
          {tasks.error instanceof Error
            ? tasks.error.message
            : "Could not load the tasks."}
        </p>
      ) : tasks.data.results.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={<ListChecks size={20} strokeWidth={1.9} aria-hidden />}
              title="No tasks here"
              text={
                filters.status === "open"
                  ? "Nothing is waiting. Change the filters to look further back."
                  : "No task matches these filters."
              }
            />
          </CardBody>
        </Card>
      ) : (
        <Card>
          <div className="mc-rows">
            {tasks.data.results.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                zone={zoneOf(t)}
                onChange={() => setForm({ task: t })}
                onDone={() => setClosing({ task: t, mode: "complete" })}
                onCancel={() => setClosing({ task: t, mode: "cancel" })}
              />
            ))}
          </div>
          {tasks.data.total_pages > 1 && (
            <div className="border-t border-[var(--c-border-soft)] px-5 pb-3.5">
              <Pager
                page={tasks.data.page}
                totalPages={tasks.data.total_pages}
                count={tasks.data.count}
                onPage={(page) => setFilters((p) => ({ ...p, page }))}
              />
            </div>
          )}
        </Card>
      )}

      {form && (
        <TaskFormModal
          task={form.task}
          hospitalZone={hospitalZone}
          onClose={() => setForm(null)}
          onSaved={(t) => {
            setSaved(form.task ? "Task saved." : `Task “${t.title}” added.`);
            setForm(null);
          }}
        />
      )}
      {closing && (
        <TaskActionModal
          task={closing.task}
          mode={closing.mode}
          onClose={() => setClosing(null)}
        />
      )}
    </>
  );
}
