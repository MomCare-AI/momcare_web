"use client";

import { useState } from "react";

import { ApiError } from "@/core/api/request";
import { Loader } from "@/shared/ui/Loader";

import { useAlertResponse, useAncReport, useExecutiveReport } from "../hooks";
import type { GroupBy, ReportFilters } from "../types";
import { reportErrorText } from "../words";
import { AlertResponseReport } from "./AlertResponseReport";
import { AncReport } from "./AncReport";
import { ExecutiveReport } from "./ExecutiveReport";
import { ExportsPanel } from "./ExportsPanel";
import { PeriodPicker, type BranchOption } from "./PeriodBar";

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
      <PeriodPicker
        applied={applied}
        onApply={setApplied}
        branches={branches}
        serverError={dateProblem(q.error)}
      />
      {q.isPending ? (
        <Loader kind="report" label="Building the report" />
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
      <PeriodPicker
        applied={applied}
        onApply={setApplied}
        branches={branches}
        serverError={dateProblem(q.error)}
      />
      {q.isPending ? (
        <Loader kind="report" label="Building the report" />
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
      <PeriodPicker
        applied={applied}
        onApply={setApplied}
        branches={branches}
        serverError={dateProblem(q.error)}
      />
      {q.isPending ? (
        <Loader kind="report" label="Building the report" />
      ) : (
        <Outcome error={q.error}>
          {q.data ? (
            <AlertResponseReport
              report={q.data}
              groupBy={groupBy}
              onGroupBy={setGroupBy}
              loading={q.isPlaceholderData}
            />
          ) : null}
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
