"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useSymptomReports } from "../hooks";
import type { Severity } from "../types";
import { SymptomRow } from "./SymptomRows";
import { SelectField } from "@/shared/ui/SelectField";

const SEVERITIES: { value: Severity | ""; label: string }[] = [
  { value: "", label: "Any severity" },
  { value: "emergency", label: "Emergency" },
  { value: "urgent", label: "Urgent" },
  { value: "none", label: "No danger sign" },
];

/**
 * What patients have told the hospital through the app. A dangerous sign has already raised an alert, so this is
 * the record of what she said and what her latest reading was, not the place alerts are worked.
 */
export function SymptomReportsList({ patientId }: { patientId?: string }) {
  const [severity, setSeverity] = useState<Severity | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error } = useSymptomReports({
    patient: patientId ?? "",
    severity,
    from,
    to,
    mine,
    page,
  });
  const reset = () => setPage(1);

  return (
    <>
      {!patientId && (
        <PageHeader
          title="Symptom reports"
          description="Danger signs and notes patients sent from the app. A sign that needs care has already raised an alert: work it from Alerts. This is the record of what she said and her reading at the time."
        />
      )}
      <div className="mc-formgrid" style={{ marginBottom: 16 }}>
        <div>
          <label className="mc-label" htmlFor="sym-severity">
            Severity
          </label>
          <SelectField
            id="sym-severity"
            className="mc-input"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value as Severity | "");
              reset();
            }}
          >
            {SEVERITIES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div>
          <label className="mc-label" htmlFor="sym-from">
            From
          </label>
          <input
            id="sym-from"
            type="date"
            className="mc-input"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              reset();
            }}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="sym-to">
            To
          </label>
          <input
            id="sym-to"
            type="date"
            className="mc-input"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              reset();
            }}
          />
        </div>
        {!patientId && (
          <div className="flex items-end pb-2.5">
            <label className="mc-check">
              <input
                type="checkbox"
                checked={mine}
                onChange={(e) => {
                  setMine(e.target.checked);
                  reset();
                }}
              />
              <span>Only patients I look after</span>
            </label>
          </div>
        )}
      </div>

      <Card>
        <CardBody>
          {isPending ? (
            <RowSkeleton count={4} variant="plain" />
          ) : isError ? (
            <EmptyState
              title="Could not load the symptom reports"
              text={
                error instanceof Error
                  ? error.message
                  : "Try again in a moment."
              }
            />
          ) : data.results.length === 0 ? (
            <EmptyState
              title="No symptom reports"
              text={
                patientId
                  ? "She has not reported any symptoms."
                  : "Nothing matches these filters."
              }
            />
          ) : (
            <div className="mc-rows -my-2 [&>.mc-row]:px-0!">
              {data.results.map((r) => (
                <SymptomRow key={r.id} r={r} showPatient={!patientId} />
              ))}
            </div>
          )}
          {data && (
            <Pager
              page={page}
              totalPages={data.total_pages}
              count={data.count}
              onPage={setPage}
            />
          )}
        </CardBody>
      </Card>
    </>
  );
}
