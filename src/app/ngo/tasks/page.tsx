"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Hand,
  Play,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";

import {
  Card,
  Choices,
  Dot,
  EmptyRow,
  Figures,
  Person,
  TableCard,
  useSteps,
} from "@/features/ngo/components/blocks";
import { TableRowsSkeleton } from "@/features/ngo/components/NgoSkeletons";
import {
  ErrorNote,
  PageHeader,
  btnSmall,
  btnSmallPrimary,
  field,
} from "@/features/ngo/components/ui";
import { useNgoSession } from "@/features/ngo/hooks/useNgoSession";
import { useNgoTasks, useTaskAction } from "@/features/ngo/tasks/hooks";
import {
  groupOf,
  isOpen,
  taskBars,
  workload,
} from "@/features/ngo/tasks/numbers";
import {
  TaskPill,
  dueWords,
  subjectOf,
  taskLook,
} from "@/features/ngo/tasks/taskLook";
import type { NgoTask, TaskFilter } from "@/features/ngo/tasks/types";
import { Face } from "@/shared/faces/Face";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/ActionMenu";
import { AxisBars } from "@/shared/ui/charts";

const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "mine", label: "Mine" },
  { value: "unassigned", label: "Unassigned" },
  { value: "overdue", label: "Overdue" },
  { value: "all", label: "All" },
];

const NOBODY = "nobody";

export default function NgoTasksPage() {
  const [filter, setFilter] = useState<TaskFilter>("open");
  const tasks = useNgoTasks(filter);
  const [by, setBy] = useState<"due" | "kind">("due");
  // A bar of the chart, or a person beside it, narrows the list below.
  const [group, setGroup] = useState<string | null>(null);
  const [person, setPerson] = useState<string | null>(null);

  const open = tasks.data?.filter(isOpen) ?? [];
  const shown = tasks.data?.filter(
    (t) =>
      (group === null || (isOpen(t) && groupOf(t, by) === group)) &&
      (person === null ||
        (isOpen(t) && (t.assigned_to?.id ?? NOBODY) === person))
  );
  const clear = () => {
    setGroup(null);
    setPerson(null);
  };
  const narrowed = group !== null || person !== null;

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Tasks"
        subtitle="Follow-ups the portal opened for your team: quiet bands, returns due, referrals and low stock."
      />
      <Choices
        label="Which tasks"
        options={FILTERS}
        value={filter}
        onChange={(f) => {
          setFilter(f);
          clear();
        }}
      />

      <ErrorNote error={tasks.error} />

      {open.length > 0 && (
        <div className="ngo-split">
          <Card
            title={by === "due" ? "When they fall due" : "What they are about"}
            tools={
              <Choices
                size="sm"
                label="Group the tasks"
                value={by}
                onChange={(next) => {
                  setBy(next);
                  setGroup(null);
                }}
                options={[
                  { value: "due", label: "Due date" },
                  { value: "kind", label: "Kind" },
                ]}
              />
            }
          >
            <div className="ngo-plot">
              <Figures
                items={[
                  { label: "still to do", value: open.length },
                  {
                    label: "past their date",
                    value: open.filter((t) => t.is_overdue).length,
                  },
                  {
                    label: "started",
                    value: open.filter((t) => t.status === "in_progress")
                      .length,
                  },
                ]}
              />
              <AxisBars
                label={by === "due" ? "Tasks by due date" : "Tasks by kind"}
                yLabel="Tasks"
                xLabel="Choose a bar to see only those tasks"
                height={214}
                bars={taskBars(open, by)}
                picked={group}
                onPick={(key) => setGroup(group === key ? null : key)}
                series={[
                  { key: "overdue", label: "Overdue", tone: "high" },
                  { key: "in_progress", label: "Started", tone: "main" },
                  { key: "open", label: "Not started", tone: "lime" },
                ]}
              />
            </div>
          </Card>
          <Card title="Who has them">
            <ul className="ngo-list ngo-scroll">
              {workload(open).map((w) => {
                const key = w.id ?? NOBODY;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      className="ngo-item"
                      aria-pressed={person === key}
                      onClick={() => setPerson(person === key ? null : key)}
                    >
                      {w.id ? (
                        <Face id={w.id} kind="staff" size={42} palette="ngo" />
                      ) : (
                        <Dot icon={Hand} tone="lime" size={18} />
                      )}
                      <span className="ngo-item-main">
                        <span className="ngo-item-title">{w.name}</span>
                        <span className="ngo-item-sub">
                          {w.overdue
                            ? `${w.overdue} past the date`
                            : "All in time"}
                        </span>
                      </span>
                      <span className="ngo-item-num">{w.open}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}

      <TaskTable
        // A new filter starts the list from its first rows again.
        key={`${filter}-${group}-${person}`}
        tasks={shown}
        loading={tasks.isLoading}
        clear={narrowed ? clear : undefined}
      />
    </div>
  );
}

function TaskTable({
  tasks,
  loading,
  clear,
}: {
  tasks: NgoTask[] | undefined;
  loading: boolean;
  /** Shows every task again after a bar or a person was chosen. */
  clear?: () => void;
}) {
  const act = useTaskAction();
  const steps = useSteps(tasks);
  // The task being completed, and the note typed so far.
  const [completing, setCompleting] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const closeComplete = () => {
    setCompleting(null);
    setNote("");
  };

  return (
    <>
      <ErrorNote error={act.error} />
      <TableCard
        title="Tasks"
        count={tasks?.length}
        more={steps.more}
        tools={
          clear && (
            <button type="button" className="mc-btn-ghost" onClick={clear}>
              <X size={16} strokeWidth={1.9} aria-hidden />
              Show all of them
            </button>
          )
        }
      >
        <thead>
          <tr>
            <th>Task</th>
            <th>About</th>
            <th>Due</th>
            <th>Status</th>
            <th>Assigned to</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading && <TableRowsSkeleton cols={6} />}
          {tasks?.length === 0 && (
            <EmptyRow
              cols={6}
              icon={ClipboardCheck}
              tone="lime"
              title="No tasks here."
              text="The portal opens a task when a band goes quiet, a return is due or stock runs low."
            />
          )}
          {steps.rows?.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              act={act}
              completing={completing === t.id}
              onComplete={() => {
                setCompleting(t.id);
                setNote("");
              }}
              form={
                <form
                  className="ngo-rowform"
                  onSubmit={(e) => {
                    e.preventDefault();
                    act.mutate(
                      { kind: "complete", id: t.id, note },
                      { onSuccess: closeComplete }
                    );
                  }}
                >
                  <label className="ngo-field">
                    What was done? (optional)
                    <input
                      maxLength={2000}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className={field}
                    />
                  </label>
                  <div className="ngo-actions">
                    <button
                      type="submit"
                      disabled={act.isPending}
                      className={btnSmallPrimary}
                    >
                      Mark done
                    </button>
                    <button
                      type="button"
                      className={btnSmall}
                      onClick={closeComplete}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              }
            />
          ))}
        </tbody>
      </TableCard>
    </>
  );
}

function TaskRow({
  task: t,
  act,
  completing,
  onComplete,
  form,
}: {
  task: NgoTask;
  act: ReturnType<typeof useTaskAction>;
  completing: boolean;
  onComplete: () => void;
  form: React.ReactNode;
}) {
  const session = useNgoSession();
  const mine = session != null && t.assigned_to?.id === session.userId;
  const unassigned = t.assigned_to === null;
  // bands/services.can_work_task: an admin works any task, a coordinator only
  // an unassigned one or their own (review batch 43: Start/Complete were
  // offered on others' tasks, then refused 403).
  const canWork = session?.roleCode === "ngo_admin" || unassigned || mine;
  const { Icon, tone } = taskLook(t);
  return (
    <tr>
      <td className="mc-dtable-primary">
        <span className="ngo-who">
          <Dot icon={Icon} tone={isOpen(t) ? tone : "soft"} size={18} />
          <span className="ngo-item-main ngo-task">
            <span className="ngo-who-name">{t.title}</span>
            <span className="ngo-item-sub">{t.type_label}</span>
            {t.detail && <span className="ngo-item-sub">{t.detail}</span>}
            {t.resolution_note && (
              <span className="ngo-item-sub">Note: {t.resolution_note}</span>
            )}
          </span>
        </span>
      </td>
      <td>{subjectOf(t)}</td>
      <td>{dueWords(t)}</td>
      <td>
        <TaskPill task={t} />
      </td>
      <td>
        {t.assigned_to ? (
          <Person
            staff
            id={t.assigned_to.id}
            name={t.assigned_to.name}
            size={32}
          />
        ) : (
          <span className="ngo-hint">Unassigned</span>
        )}
      </td>
      <td>
        {isOpen(t) &&
          (completing ? (
            form
          ) : (
            <ActionMenu label={`Actions for ${t.title}`}>
              {t.status === "open" && canWork && (
                <ActionMenuItem
                  icon={<Play size={15} aria-hidden />}
                  label="Start"
                  disabled={act.isPending}
                  onClick={() => act.mutate({ kind: "start", id: t.id })}
                />
              )}
              {canWork && (
                <ActionMenuItem
                  icon={<CheckCircle2 size={15} aria-hidden />}
                  label="Complete"
                  disabled={act.isPending}
                  onClick={onComplete}
                />
              )}
              {unassigned && session && (
                <ActionMenuItem
                  icon={<UserPlus size={15} aria-hidden />}
                  label="Take it"
                  disabled={act.isPending}
                  onClick={() =>
                    act.mutate({
                      kind: "assign",
                      id: t.id,
                      memberId: session.userId,
                    })
                  }
                />
              )}
              {mine && (
                <ActionMenuItem
                  icon={<UserMinus size={15} aria-hidden />}
                  label="Release"
                  disabled={act.isPending}
                  onClick={() =>
                    act.mutate({ kind: "assign", id: t.id, memberId: null })
                  }
                />
              )}
            </ActionMenu>
          ))}
      </td>
    </tr>
  );
}
