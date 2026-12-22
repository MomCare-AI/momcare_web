"use client";

import { useState } from "react";
import { MessageCircleHeart } from "lucide-react";

import { Filter, Panel, Toggle } from "@/features/daily-work/parts";
import { Pager } from "@/features/platform-admin/components/Pager";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";

import { useSymptomReports } from "../hooks";
import type { Severity } from "../types";
import { SymptomCharts } from "./SymptomCharts";
import { SymptomRow } from "./SymptomRows";
import s from "./symptoms.module.css";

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
  const rows = data?.results ?? [];

  return (
    <>
      {!patientId && (
        <PageHeader
          title="Symptom reports"
          description="What patients told us in the app. A sign that needs care has already raised an alert, so work it from Alerts."
        />
      )}
      {!patientId && rows.length > 0 && (
        <SymptomCharts
          reports={rows}
          note={
            data && data.count > rows.length
              ? `This page: ${rows.length} of ${data.count}`
              : undefined
          }
        />
      )}

      <Panel
        flush
        title={patientId ? "What she reported" : "Every report"}
        count={data?.count}
        aside={
          <>
            {!patientId && (
              <Toggle
                label="Only patients I look after"
                checked={mine}
                onChange={(checked) => {
                  setMine(checked);
                  reset();
                }}
              />
            )}
            <Filter label="Severity" htmlFor="sym-severity">
              <SelectField
                id="sym-severity"
                className="mc-input"
                value={severity}
                onChange={(e) => {
                  setSeverity(e.target.value as Severity | "");
                  reset();
                }}
              >
                {SEVERITIES.map((x) => (
                  <option key={x.value} value={x.value}>
                    {x.label}
                  </option>
                ))}
              </SelectField>
            </Filter>
            <Filter label="From" htmlFor="sym-from">
              <input
                id="sym-from"
                type="date"
                className="mc-input"
                value={from}
                max={to || undefined}
                onChange={(e) => {
                  setFrom(e.target.value);
                  reset();
                }}
              />
            </Filter>
            <Filter label="To" htmlFor="sym-to">
              <input
                id="sym-to"
                type="date"
                className="mc-input"
                value={to}
                min={from || undefined}
                onChange={(e) => {
                  setTo(e.target.value);
                  reset();
                }}
              />
            </Filter>
          </>
        }
      >
        {isPending ? (
          <RowSkeleton count={4} variant="plain" />
        ) : isError ? (
          <EmptyState
            title="Could not load the symptom reports"
            text={
              error instanceof Error ? error.message : "Try again in a moment."
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={
              <MessageCircleHeart size={22} strokeWidth={1.9} aria-hidden />
            }
            title="No symptom reports"
            text={
              patientId
                ? "She has not reported any symptoms."
                : "Nothing matches these filters."
            }
          />
        ) : (
          rows.map((r) => (
            <SymptomRow key={r.id} r={r} showPatient={!patientId} />
          ))
        )}
        {data && data.total_pages > 1 && (
          <div className={s.pages}>
            <Pager
              page={page}
              totalPages={data.total_pages}
              count={data.count}
              onPage={setPage}
            />
          </div>
        )}
      </Panel>
    </>
  );
}
