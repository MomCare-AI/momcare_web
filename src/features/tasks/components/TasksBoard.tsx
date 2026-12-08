"use client";

import { useState } from "react";

import { HandoversPanel } from "./HandoversPanel";
import { TasksPanel } from "./TasksPanel";

type Tab = "tasks" | "handovers";

/** Tasks and shift handovers: the care team's to-do list and the note that passes a shift on. */
export function TasksBoard({
  myStaffId,
  hospitalZone,
  initialTab = "tasks",
}: {
  myStaffId: string | null;
  hospitalZone: string | null;
  initialTab?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const tabs: { id: Tab; label: string }[] = [
    { id: "tasks", label: "Tasks" },
    { id: "handovers", label: "Shift handovers" },
  ];
  return (
    <>
      <div
        role="tablist"
        className="mc-tabs"
        aria-label="Tasks and handovers"
        style={{ marginBottom: 16 }}
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            className="mc-tab"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "tasks" ? (
          <TasksPanel
            hospitalZone={hospitalZone}
            canAssignToMe={myStaffId !== null}
          />
        ) : (
          <HandoversPanel myStaffId={myStaffId} hospitalZone={hospitalZone} />
        )}
      </div>
    </>
  );
}
