"use client";

import { useState } from "react";

import { HandoversPanel } from "./HandoversPanel";
import { TasksPanel } from "./TasksPanel";

type Tab = "tasks" | "handovers";

/**
 * The portal draws the current tab from aria-current="page"; these are ARIA
 * tabs (aria-selected), so the same teal label and underline are applied
 * here. Important (!) because the unlayered .mc-tab rules outrank utilities.
 */
const ACTIVE_TAB =
  "text-[var(--c-teal)]! font-semibold! after:absolute after:inset-x-[15px] after:-bottom-px after:h-0.5 after:bg-[var(--c-teal)]! after:content-['']";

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
      <div role="tablist" className="mc-tabs" aria-label="Tasks and handovers">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            className={tab === t.id ? `mc-tab ${ACTIVE_TAB}` : "mc-tab"}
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
