"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarRange, ChevronDown } from "lucide-react";

import { TabActions, useOnTabRow } from "@/shared/ui/TabActions";

import type { ReportFilters } from "../types";
import { rangeProblem } from "../words";
import { SelectField } from "@/shared/ui/SelectField";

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
        marginBottom: 16,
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
          <SelectField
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
          </SelectField>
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

/** "1 Dec 2026" for a YYYY-MM-DD, read as that calendar day wherever the viewer is. */
function day(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** What the report is read over, in a few words: "Last 6 months · All my branches". */
export function periodSummary(
  applied: ReportFilters,
  branches: BranchOption[],
  hideBranch?: boolean
): string {
  const { from, to, location } = applied;
  const dates =
    from && to
      ? `${day(from)} – ${day(to)}`
      : from
        ? `From ${day(from)}`
        : to
          ? `Until ${day(to)}`
          : "Last 6 months";
  if (hideBranch || branches.length === 0) return dates;
  const branch = branches.find((b) => b.id === location)?.name;
  return `${dates} · ${branch ?? "All my branches"}`;
}

/**
 * The report period on the page's tab row: one button that says what the
 * report covers and opens the same form in a small panel. Without a tab row
 * (a test, another page) it is the plain form, as before.
 */
export function PeriodPicker(props: Parameters<typeof PeriodBar>[0]) {
  const onTabRow = useOnTabRow();
  const [opened, setOpened] = useState(false);
  // A date the server refused has to be seen, so the panel stays open on it
  // until it is closed.
  const [errorClosed, setErrorClosed] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { serverError } = props;
  const open = opened || (Boolean(serverError) && errorClosed !== serverError);
  const close = () => {
    setOpened(false);
    setErrorClosed(serverError ?? null);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- close reads the current error only
  }, [open]);

  if (!onTabRow) return <PeriodBar {...props} />;
  return (
    <TabActions>
      <div ref={wrapRef} className="mc-period-picker">
        <button
          type="button"
          className="mc-btn-ghost"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => (open ? close() : setOpened(true))}
        >
          <CalendarRange size={15} strokeWidth={1.9} aria-hidden />
          <span>
            {periodSummary(props.applied, props.branches, props.hideBranch)}
          </span>
          <ChevronDown size={14} strokeWidth={1.9} aria-hidden />
        </button>
        {open ? (
          <div
            role="dialog"
            aria-label="Report period"
            className="mc-period-panel"
          >
            <PeriodBar
              {...props}
              onApply={(f) => {
                props.onApply(f);
                close();
              }}
            />
          </div>
        ) : null}
      </div>
    </TabActions>
  );
}
