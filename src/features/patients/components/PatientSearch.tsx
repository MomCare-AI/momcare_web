"use client";

import { useState } from "react";

import { usePatientList } from "../hooks/usePatients";

export interface PatientRef {
  id: string;
  name: string;
}

/**
 * Find one of the hospital's patients by name, MRN or phone. Shows the chosen
 * patient with a way to change, so a form never holds a half-typed search.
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
  const { data, isFetching } = usePatientList(text.trim(), 1, false, 6);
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
  return (
    <>
      <input
        id={id}
        className="mc-input"
        placeholder="Search by name, MRN or phone"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {text.trim().length >= 2 && (
        <div
          role="list"
          aria-label="Matching patients"
          style={{ marginTop: 6 }}
        >
          {(data?.results ?? []).map((p) => (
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
          {!isFetching && (data?.results.length ?? 0) === 0 && (
            <p className="mc-hint">No patient matches.</p>
          )}
        </div>
      )}
    </>
  );
}
