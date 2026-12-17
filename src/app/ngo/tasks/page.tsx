"use client";

import { useState } from "react";
import { CheckCircle2, Play, UserMinus, UserPlus } from "lucide-react";

import { useNgoSession } from "@/features/ngo/hooks/useNgoSession";
import {
  ErrorNote,
  PageHeader,
  Pill,
  btnPrimary,
  btnSmall,
  field,
} from "@/features/ngo/components/ui";
import { useNgoTasks, useTaskAction } from "@/features/ngo/tasks/hooks";
import type { NgoTask, TaskFilter } from "@/features/ngo/tasks/types";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/ActionMenu";

const FILTERS: { id: TaskFilter; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "mine", label: "Mine" },
  { id: "unassigned", label: "Unassigned" },
  { id: "overdue", label: "Overdue" },
  { id: "all", label: "All" },
];

function subjectOf(t: NgoTask): string {
  if (t.band_serial) return `Band ${t.band_serial}`;
  if (t.community_member) return t.community_member.name;
  if (t.supply_item) return t.supply_item.name;
  if (t.training_record)
    return `${t.training_record.course} (${t.training_record.holder})`;
  return "—";
}

function statusPill(t: NgoTask) {
  if (t.status === "done") return <Pill tone="green">Done</Pill>;
  if (t.status === "cancelled") return <Pill tone="slate">Cancelled</Pill>;
  if (t.is_overdue) return <Pill tone="red">Overdue</Pill>;
  if (t.status === "in_progress") return <Pill tone="teal">In progress</Pill>;
  return <Pill tone="amber">Open</Pill>;
}

export default function NgoTasksPage() {
  const [filter, setFilter] = useState<TaskFilter>("open");
  const tasks = useNgoTasks(filter);
  const act = useTaskAction();
  const session = useNgoSession();
  // The task being completed, and the note typed so far.
  const [completing, setCompleting] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const closeComplete = () => {
    setCompleting(null);
    setNote("");
  };

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle="Follow-ups the portal opened for your team: bands that went quiet, returns due, referrals and low stock."
      />

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              filter === f.id
                ? "bg-teal-600 text-white"
                : "border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <ErrorNote error={tasks.error ?? act.error} />

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Task</th>
              <th className="px-4 py-3">About</th>
              <th className="px-4 py-3">Due</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Assigned to</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  Loading tasks…
                </td>
              </tr>
            )}
            {tasks.data?.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  No tasks here.
                </td>
              </tr>
            )}
            {tasks.data?.map((t) => {
              const isOpen = t.status === "open" || t.status === "in_progress";
              const mine =
                session != null && t.assigned_to?.id === session.userId;
              const unassigned = t.assigned_to === null;
              // bands/services.can_work_task: an admin works any task, a
              // coordinator only an unassigned one or their own (review batch 43:
              // Start/Complete were offered on others' tasks, then refused 403).
              const canWork =
                session?.roleCode === "ngo_admin" || unassigned || mine;
              return (
                <tr key={t.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-500">{t.type_label}</p>
                    {t.detail && (
                      <p className="mt-1 text-xs text-slate-600">{t.detail}</p>
                    )}
                    {t.resolution_note && (
                      <p className="mt-1 text-xs text-slate-500">
                        Note: {t.resolution_note}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{subjectOf(t)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {t.due_at ? new Date(t.due_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3">{statusPill(t)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {t.assigned_to?.name ?? "Unassigned"}
                  </td>
                  <td className="px-4 py-3">
                    {isOpen && completing !== t.id && (
                      <ActionMenu label={`Actions for ${t.title}`}>
                        {t.status === "open" && canWork && (
                          <ActionMenuItem
                            icon={<Play size={15} aria-hidden />}
                            label="Start"
                            disabled={act.isPending}
                            onClick={() =>
                              act.mutate({ kind: "start", id: t.id })
                            }
                          />
                        )}
                        {canWork && (
                          <ActionMenuItem
                            icon={<CheckCircle2 size={15} aria-hidden />}
                            label="Complete"
                            disabled={act.isPending}
                            onClick={() => {
                              setCompleting(t.id);
                              setNote("");
                            }}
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
                              act.mutate({
                                kind: "assign",
                                id: t.id,
                                memberId: null,
                              })
                            }
                          />
                        )}
                      </ActionMenu>
                    )}
                    {isOpen && completing === t.id && (
                      <form
                        className="flex flex-col gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          act.mutate(
                            { kind: "complete", id: t.id, note },
                            { onSuccess: closeComplete }
                          );
                        }}
                      >
                        <label className="text-xs font-medium text-slate-700">
                          What was done? (optional)
                          <input
                            maxLength={2000}
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            className={`${field} mt-1 py-1.5 text-xs`}
                          />
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={act.isPending}
                            className={`${btnPrimary} px-3 py-1.5 text-xs`}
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
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
