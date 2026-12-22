"use client";

import { ClipboardList, ListChecks, Plus, X } from "lucide-react";
import { useState } from "react";

import {
  Figures,
  Filter,
  Foot,
  Panel,
  Queue,
  Split,
  showRow,
} from "@/features/daily-work/parts";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Face } from "@/shared/faces/Face";
import { formatZoned } from "@/shared/lib/zoned";
import { AxisBars, ShareRows } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";
import { Switch } from "@/shared/ui/Switch";

import {
  dueBars,
  dueKey,
  dueNext,
  personBars,
  personKey,
  priorityShare,
  type TaskView,
} from "../charts";
import { useTasks } from "../hooks";
import type { Task, TaskFilters } from "../types";
import {
  FEATURE_OFF_TEXT,
  PRIORITIES,
  PRIORITY_LABEL,
  isFeatureOff,
} from "../words";
import { TaskActionModal } from "./TaskActionModal";
import { TaskFormModal } from "./TaskFormModal";
import { TaskRow } from "./TaskRow";
import s from "./tasks.module.css";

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

const VIEWS: { value: TaskView; label: string }[] = [
  { value: "day", label: "By day" },
  { value: "person", label: "By person" },
];

interface Pick {
  bar: string | null;
  priority: string | null;
}
const NOTHING: Pick = { bar: null, priority: null };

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
  const [view, setView] = useState<TaskView>("day");
  const [pick, setPick] = useState<Pick>(NOTHING);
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
  const filter = <K extends keyof TaskFilters>(k: K, v: TaskFilters[K]) => {
    setFilters((p) => ({ ...p, [k]: v, page: 1 }));
    setPick(NOTHING);
  };

  if (isFeatureOff(tasks.error))
    return <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>;

  const rows = tasks.data?.results ?? [];
  const barOf = (t: Task) =>
    view === "day" ? dueKey(t, zoneOf(t)) : personKey(t);
  const inPriority = rows.filter(
    (t) => !pick.priority || t.priority === pick.priority
  );
  const shown = inPriority.filter((t) => !pick.bar || barOf(t) === pick.bar);
  const overdue = inPriority.filter((t) => t.is_overdue).length;
  const partial =
    tasks.data && tasks.data.count > rows.length
      ? `This page: ${rows.length} of ${tasks.data.count}`
      : undefined;

  return (
    <>
      {rows.length > 0 && (
        <Split>
          <Panel
            className={s.quietFigs}
            title={view === "day" ? "When tasks are due" : "Who has the tasks"}
            note={partial}
            aside={
              <Switch
                label="Group the bars"
                options={VIEWS}
                value={view}
                onChange={(next) => {
                  setView(next);
                  setPick((p) => ({ ...p, bar: null }));
                }}
              />
            }
          >
            <Figures
              items={[
                { label: "Tasks", value: inPriority.length },
                {
                  label: "Late",
                  value: overdue,
                  tone: overdue > 0 ? "high" : undefined,
                },
                {
                  label: "Today",
                  value: inPriority.filter((t) => dueKey(t, zoneOf(t)) === "0")
                    .length,
                },
                {
                  label: "Without a person",
                  value: inPriority.filter((t) => !t.assigned_to).length,
                },
              ]}
            />
            <AxisBars
              label={
                view === "day" ? "Tasks by due day" : "Tasks by who has them"
              }
              yLabel="Tasks"
              xLabel={view === "day" ? "Day they are due" : "Assigned person"}
              height={242}
              bars={
                view === "day"
                  ? dueBars(inPriority, zoneOf, hospitalZone)
                  : personBars(inPriority)
              }
              series={[
                // The same colours as "By priority" beside it and the chips
                // in the list, so urgent reads the same everywhere on the page.
                { key: "urgent", label: "Urgent", tone: "high" },
                { key: "soon", label: "Soon", tone: "medium" },
                { key: "routine", label: "Routine", tone: "main" },
              ]}
              picked={pick.bar}
              onPick={(bar) =>
                setPick((p) => ({ ...p, bar: p.bar === bar ? null : bar }))
              }
            />
          </Panel>
          <Panel className={s.quietFigs} title="By priority" note={partial}>
            <ShareRows
              label="Tasks by priority"
              slices={priorityShare(rows)}
              picked={pick.priority}
              onPick={(priority) =>
                setPick((p) => ({
                  ...p,
                  priority: p.priority === priority ? null : priority,
                }))
              }
            />
            <Queue
              title="Due next"
              empty="None of these has a due time still to come."
              items={dueNext(shown, 2).map((t) => ({
                key: t.id,
                face: t.patient ? (
                  <Face id={t.patient.id} size={38} />
                ) : t.assigned_to ? (
                  <Face kind="staff" id={t.assigned_to.user_id} size={38} />
                ) : (
                  <span className="mc-dot" data-tone="soft" aria-hidden>
                    <ClipboardList size={18} strokeWidth={1.9} />
                  </span>
                ),
                name: t.title,
                detail: `${t.is_overdue ? "Late · " : ""}${
                  PRIORITY_LABEL[t.priority]
                } · ${t.patient?.name ?? t.assigned_to?.name ?? "Nobody has it"}`,
                time: formatZoned(t.due_at, zoneOf(t)),
                tone: t.is_overdue ? "high" : undefined,
                onOpen: () => showRow(`task-${t.id}`),
                openLabel: `Show the task “${t.title}” in the list`,
              }))}
            />
            <Foot>
              <Figures
                items={[
                  {
                    label: "About a patient",
                    value: rows.filter((t) => t.patient).length,
                  },
                  {
                    label: "From a reminder or alert",
                    value: rows.filter(
                      (t) => t.source === "reminder" || t.source === "alert"
                    ).length,
                  },
                ]}
              />
            </Foot>
          </Panel>
        </Split>
      )}

      {saved && (
        <p className="mc-alert mc-alert-success" role="status">
          {saved}
        </p>
      )}

      <Panel
        flush
        title="Task list"
        count={tasks.data?.count}
        aside={
          <>
            {(pick.bar || pick.priority) && (
              <button
                type="button"
                className="mc-picked"
                onClick={() => setPick(NOTHING)}
              >
                Showing {shown.length} of {rows.length}
                <X size={16} strokeWidth={1.9} aria-hidden />
                <span className="sr-only">Show every task</span>
              </button>
            )}
            <Filter label="Whose tasks" htmlFor="tasks-whose">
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
            </Filter>
            <Filter label="Status" htmlFor="tasks-status">
              <SelectField
                id="tasks-status"
                className="mc-input"
                value={filters.status}
                onChange={(e) =>
                  filter("status", e.target.value as TaskFilters["status"])
                }
              >
                {STATUSES.map((x) => (
                  <option key={x.value} value={x.value}>
                    {x.label}
                  </option>
                ))}
              </SelectField>
            </Filter>
            <Filter label="Priority" htmlFor="tasks-priority">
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
            </Filter>
            <Filter label="Due" htmlFor="tasks-due">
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
            </Filter>
            <button
              type="button"
              className="mc-btn"
              onClick={() => setForm({})}
            >
              <Plus size={17} strokeWidth={1.9} aria-hidden="true" />
              New task
            </button>
          </>
        }
      >
        {tasks.isPending ? (
          <RowSkeleton count={5} variant="plain" />
        ) : tasks.isError ? (
          <div style={{ padding: "0 24px 8px" }}>
            <p className="mc-alert mc-alert-error" role="alert">
              {tasks.error instanceof Error
                ? tasks.error.message
                : "Could not load the tasks."}
            </p>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<ListChecks size={20} strokeWidth={1.9} aria-hidden />}
            title="No tasks here"
            text={
              filters.status === "open"
                ? "Nothing is waiting. Change the filters to look further back."
                : "No task matches these filters."
            }
            actions={
              filters.assigned === "me" && (
                <button
                  type="button"
                  className="mc-btn-ghost"
                  onClick={() => filter("assigned", "all")}
                >
                  Show the whole team&apos;s
                </button>
              )
            }
          />
        ) : (
          <>
            {shown.map((t) => (
              <TaskRow
                key={t.id}
                anchor={`task-${t.id}`}
                task={t}
                zone={zoneOf(t)}
                onChange={() => setForm({ task: t })}
                onDone={() => setClosing({ task: t, mode: "complete" })}
                onCancel={() => setClosing({ task: t, mode: "cancel" })}
              />
            ))}
            {tasks.data.total_pages > 1 && (
              <div className={s.pages}>
                <Pager
                  page={tasks.data.page}
                  totalPages={tasks.data.total_pages}
                  count={tasks.data.count}
                  onPage={(page) => {
                    setFilters((p) => ({ ...p, page }));
                    setPick(NOTHING);
                  }}
                />
              </div>
            )}
          </>
        )}
      </Panel>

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
