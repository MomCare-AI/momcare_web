"use client";

import { useState } from "react";

import { ApiError } from "@/core/api/request";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useAlertResponse, useAncReport, useExecutiveReport } from "../hooks";
import type { GroupBy, ReportFilters } from "../types";
import { GROUPS, reportErrorText } from "../words";
import { AlertResponseReport } from "./AlertResponseReport";
import { AncReport } from "./AncReport";
import { ExecutiveReport } from "./ExecutiveReport";
import { ExportsPanel } from "./ExportsPanel";
import { PeriodBar, type BranchOption } from "./PeriodBar";

export type ServerTab = "executive" | "anc" | "alert-response" | "files";

export const SERVER_TABS: { id: ServerTab; label: string }[] = [
  { id: "executive", label: "Executive report" },
  { id: "anc", label: "WHO ANC indicators" },
  { id: "alert-response", label: "Alert response" },
  { id: "files", label: "Files" },
];

const EMPTY: ReportFilters = { from: "", to: "", location: "" };

/** The server refused the dates (400): say so beside the date boxes. */
const dateProblem = (e: unknown) =>
  e instanceof ApiError && e.status === 400 ? reportErrorText(e) : null;

function Outcome({
  error,
  children,
}: {
  error: unknown;
  children: React.ReactNode;
}) {
  if (!error) return <>{children}</>;
  if (dateProblem(error)) return null; // shown by the period bar
  return (
    <p className="mc-alert mc-alert-error" role="alert">
      {reportErrorText(error)}
    </p>
  );
}

function ExecutivePane({ branches }: { branches: BranchOption[] }) {
  const [applied, setApplied] = useState(EMPTY);
  const q = useExecutiveReport(applied);
  return (
    <>
      <PeriodBar
        applied={applied}
        onApply={setApplied}
        branches={branches}
        serverError={dateProblem(q.error)}
      />
      {q.isPending ? (
        <RowSkeleton count={4} />
      ) : (
        <Outcome error={q.error}>
          {q.data ? <ExecutiveReport report={q.data} /> : null}
        </Outcome>
      )}
    </>
  );
}

function AncPane({ branches }: { branches: BranchOption[] }) {
  const [applied, setApplied] = useState(EMPTY);
  const q = useAncReport(applied);
  return (
    <>
      <PeriodBar
        applied={applied}
        onApply={setApplied}
        branches={branches}
        serverError={dateProblem(q.error)}
      />
      {q.isPending ? (
        <RowSkeleton count={4} />
      ) : (
        <Outcome error={q.error}>
          {q.data ? <AncReport report={q.data} /> : null}
        </Outcome>
      )}
    </>
  );
}

function AlertResponsePane({ branches }: { branches: BranchOption[] }) {
  const [applied, setApplied] = useState(EMPTY);
  const [groupBy, setGroupBy] = useState<GroupBy>("clinician");
  const q = useAlertResponse(applied, groupBy);
  return (
    <>
      <PeriodBar
        applied={applied}
        onApply={setApplied}
        branches={branches}
        serverError={dateProblem(q.error)}
      />
      <div style={{ marginBottom: 14, maxWidth: 260 }}>
        <label className="mc-label" htmlFor="rep-group">
          Group by
        </label>
        <select
          id="rep-group"
          className="mc-input"
          value={groupBy}
          onChange={(e) => setGroupBy(e.target.value as GroupBy)}
        >
          {GROUPS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
      </div>
      {q.isPending ? (
        <RowSkeleton count={4} />
      ) : (
        <Outcome error={q.error}>
          {q.data ? <AlertResponseReport report={q.data} /> : null}
        </Outcome>
      )}
    </>
  );
}

/** The four reports the server builds, one pane per tab. */
export function ServerReportPane({
  tab,
  branches,
  isHospitalAdmin,
}: {
  tab: ServerTab;
  branches: BranchOption[];
  isHospitalAdmin: boolean;
}) {
  switch (tab) {
    case "executive":
      return <ExecutivePane branches={branches} />;
    case "anc":
      return <AncPane branches={branches} />;
    case "alert-response":
      return <AlertResponsePane branches={branches} />;
    case "files":
      return (
        <ExportsPanel isHospitalAdmin={isHospitalAdmin} branches={branches} />
      );
  }
}
