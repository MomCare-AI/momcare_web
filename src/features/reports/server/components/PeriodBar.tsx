"use client";

import { useState } from "react";

import type { ReportFilters } from "../types";
import { rangeProblem } from "../words";

export interface BranchOption {
  id: string;
  name: string;
}

/**
 * The date range and branch a report is read over. Nothing is asked of the
 * server until Apply, so typing a date never fires a request; an empty range
 * is the server's own default (the last six months).
 */
export function PeriodBar({
  applied,
  onApply,
  branches,
  hideBranch,
  serverError,
}: {
  applied: ReportFilters;
  onApply: (f: ReportFilters) => void;
  branches: BranchOption[];
  /** A report with no branch (the access log) leaves the picker out. */
  hideBranch?: boolean;
  serverError?: string | null;
}) {
  const [draft, setDraft] = useState(applied);
  const problem = rangeProblem(draft.from, draft.to);
  const unchanged =
    draft.from === applied.from &&
    draft.to === applied.to &&
    draft.location === applied.location;

  return (
    <form
      className="mc-actions"
      aria-label="Report period"
      style={{
        alignItems: "flex-end",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 14,
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!problem) onApply(draft);
      }}
    >
      <div>
        <label className="mc-label" htmlFor="rep-from">
          From
        </label>
        <input
          id="rep-from"
          type="date"
          className="mc-input"
          value={draft.from}
          max={draft.to || undefined}
          onChange={(e) => setDraft({ ...draft, from: e.target.value })}
        />
      </div>
      <div>
        <label className="mc-label" htmlFor="rep-to">
          To
        </label>
        <input
          id="rep-to"
          type="date"
          className="mc-input"
          value={draft.to}
          min={draft.from || undefined}
          onChange={(e) => setDraft({ ...draft, to: e.target.value })}
        />
      </div>
      {!hideBranch && branches.length > 0 ? (
        <div>
          <label className="mc-label" htmlFor="rep-location">
            Branch
          </label>
          <select
            id="rep-location"
            className="mc-input"
            value={draft.location}
            onChange={(e) => setDraft({ ...draft, location: e.target.value })}
          >
            <option value="">All my branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <button
        type="submit"
        className="mc-btn"
        disabled={Boolean(problem) || unchanged}
      >
        Apply
      </button>
      {draft.from || draft.to || draft.location ? (
        <button
          type="button"
          className="mc-btn-ghost"
          onClick={() => {
            const empty = { from: "", to: "", location: "" };
            setDraft(empty);
            onApply(empty);
          }}
        >
          Reset
        </button>
      ) : null}
      <div style={{ flexBasis: "100%" }}>
        {problem ? (
          <p className="mc-field-error" role="alert">
            {problem}
          </p>
        ) : serverError ? (
          <p className="mc-field-error" role="alert">
            {serverError}
          </p>
        ) : (
          <p className="mc-hint" style={{ margin: 0 }}>
            Leave the dates empty for the last six months. A report covers at
            most 366 days.
          </p>
        )}
      </div>
    </form>
  );
}
