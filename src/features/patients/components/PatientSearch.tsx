"use client";

import { useState } from "react";

import { useSelectedLocationId } from "@/features/locations/LocationScopeContext";

import { usePatientList } from "../hooks/usePatients";

export interface PatientRef {
  id: string;
  name: string;
}

/** How many patients the list shows before the search is needed. */
const LIST_SIZE = 50;

/**
 * Pick one of the hospital's patients. The active patients are listed at once
 * (only the branch chosen in the sidebar, when one is chosen) and typing a
 * name, MRN or phone narrows the list. Shows the chosen patient with a way to
 * change, so a form never holds a half-typed search.
 */
export function PatientSearch({
  id,
  value,
  onChange,
}: {
  /** The search box's id, so a label can point at it. */
  id: string;
  value: PatientRef | null;
  onChange: (p: PatientRef | null) => void;
}) {
  const [text, setText] = useState("");
  const location = useSelectedLocationId();
  const search = text.trim();
  const { data, isFetching } = usePatientList(
    search,
    1,
    false,
    LIST_SIZE,
    undefined,
    undefined,
    { location, isActive: true }
  );
  if (value) {
    return (
      <div className="mc-row">
        <div className="mc-row-main">
          <div className="mc-row-title">{value.name}</div>
        </div>
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={() => onChange(null)}
        >
          Change
        </button>
      </div>
    );
  }
  const rows = data?.results ?? [];
  const more = (data?.count ?? 0) - rows.length;
  return (
    <>
      <input
        id={id}
        className="mc-input"
        placeholder="Search by name, MRN or phone"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <p className="mc-hint" style={{ marginTop: 6 }}>
        {location
          ? "Active patients at the branch chosen in the sidebar."
          : "Active patients at every branch."}
      </p>
      <div
        role="list"
        aria-label={search ? "Matching patients" : "Patients"}
        style={{ marginTop: 6, maxHeight: 260, overflowY: "auto" }}
      >
        {rows.map((p) => (
          <button
            key={p.id}
            type="button"
            role="listitem"
            className="mc-row"
            style={{ width: "100%", textAlign: "left" }}
            onClick={() => onChange({ id: p.id, name: p.full_name })}
          >
            <div className="mc-row-main">
              <div className="mc-row-title">{p.full_name}</div>
              <div className="mc-row-meta">
                {[p.mrn ? `MRN ${p.mrn}` : null, p.phone]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
          </button>
        ))}
        {isFetching && rows.length === 0 && (
          <p className="mc-hint">Loading patients…</p>
        )}
        {!isFetching && data && rows.length === 0 && (
          <p className="mc-hint">
            {search ? "No patient matches." : "No active patients here yet."}
          </p>
        )}
      </div>
      {more > 0 && (
        <p className="mc-hint" style={{ marginTop: 6 }}>
          {more} more not shown. Type a name, MRN or phone to find them.
        </p>
      )}
    </>
  );
}
