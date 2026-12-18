"use client";

import { useState } from "react";
import { Download } from "lucide-react";

import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatDateTime } from "@/shared/lib/formatDateTime";

import { useExports, useRequestExport } from "../hooks";
import type {
  ExportFormat,
  ExportReportKind,
  GroupBy,
  ReportExportRow,
} from "../types";
import {
  ADMIN_ONLY_EXPORTS,
  CSV_ONLY_EXPORTS,
  EXPORT_STATUS_BADGE,
  EXPORT_STATUS_TEXT,
  FEATURE_OFF_TEXT,
  GROUPS,
  REPORT_NAMES,
  UNDATED_EXPORTS,
  WHOLE_HOSPITAL_EXPORTS,
  formatBytes,
  isFeatureOff,
  rangeProblem,
  reportErrorText,
} from "../words";
import type { BranchOption } from "./PeriodBar";
import { SelectField } from "@/shared/ui/SelectField";

const ALL_KINDS = Object.keys(REPORT_NAMES) as ExportReportKind[];

function describe(row: ReportExportRow): string {
  const f = row.filters ?? {};
  const parts: string[] = [];
  if (f.from && f.to) parts.push(`${f.from} to ${f.to}`);
  if (f.group_by) parts.push(`grouped by ${f.group_by}`);
  if (f.location) parts.push("one branch");
  return parts.join(" · ");
}

function ExportRow({ row }: { row: ReportExportRow }) {
  return (
    <article
      className="mc-row"
      aria-label={`${REPORT_NAMES[row.report] ?? row.report} ${row.format}`}
    >
      <div className="mc-main">
        <div className="mc-title">
          {REPORT_NAMES[row.report] ?? row.report}{" "}
          <span
            className="mc-hint"
            style={{
              display: "inline",
              margin: 0,
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            {row.format.toUpperCase()}
          </span>
        </div>
        <div className="mc-meta">
          Asked {formatDateTime(row.created_at)}
          {describe(row) ? ` · ${describe(row)}` : ""}
          {row.status === "ready" && row.row_count !== null
            ? ` · ${row.row_count} rows`
            : ""}
          {row.size_bytes ? ` · ${formatBytes(row.size_bytes)}` : ""}
        </div>
        {row.status === "ready" && row.expires_at ? (
          <div className="mc-meta">
            The file stays for you until {formatDateTime(row.expires_at)}.
          </div>
        ) : null}
        {row.status === "failed" && row.error ? (
          <div className="mc-meta" role="alert">
            {row.error}
          </div>
        ) : null}
      </div>
      <span className={`mc-badge ${EXPORT_STATUS_BADGE[row.status]}`}>
        {EXPORT_STATUS_TEXT[row.status]}
      </span>
      {row.status === "ready" && row.download ? (
        <a
          className="mc-btn-ghost mc-btn-sm"
          href={row.download.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Download size={14} aria-hidden /> Download
        </a>
      ) : null}
    </article>
  );
}

/**
 * Ask for a CSV or PDF of a report, and download what is ready. The file is
 * built in the background; it leaves only through a short signed link the
 * server mints when the list is read.
 */
export function ExportsPanel({
  isHospitalAdmin,
  branches,
}: {
  isHospitalAdmin: boolean;
  branches: BranchOption[];
}) {
  const [page, setPage] = useState(1);
  const list = useExports(page);
  const request = useRequestExport();

  const kinds = ALL_KINDS.filter(
    (k) => isHospitalAdmin || !ADMIN_ONLY_EXPORTS.includes(k)
  );
  const [report, setReport] = useState<ExportReportKind>("executive");
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [location, setLocation] = useState("");
  const [groupBy, setGroupBy] = useState<GroupBy>("clinician");

  const undated = UNDATED_EXPORTS.includes(report);
  const csvOnly = CSV_ONLY_EXPORTS.includes(report);
  const wholeHospital = WHOLE_HOSPITAL_EXPORTS.includes(report);
  const problem = undated ? null : rangeProblem(from, to);
  const effectiveFormat: ExportFormat = csvOnly ? "csv" : format;

  const featureOff = isFeatureOff(list.error) || isFeatureOff(request.error);
  if (featureOff) {
    return <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>;
  }

  const submit = () => {
    request.mutate({
      report,
      format: effectiveFormat,
      filters: {
        ...(undated ? {} : { from: from || undefined, to: to || undefined }),
        ...(wholeHospital || !location ? {} : { location }),
        ...(report === "alert_response" ? { group_by: groupBy } : {}),
      },
    });
  };

  const rows = list.data?.results ?? [];

  return (
    <>
      <Card style={{ marginBottom: 16 }}>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Ask for a file</h2>
            <p className="mc-card-sub">
              Built in the background; it shows below when ready. Files expire
              and only you can open yours.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          <form
            aria-label="Request an export"
            onSubmit={(e) => {
              e.preventDefault();
              if (!problem) submit();
            }}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              alignItems: "flex-end",
            }}
          >
            <div>
              <label className="mc-label" htmlFor="exp-report">
                Report
              </label>
              <SelectField
                id="exp-report"
                className="mc-input"
                value={report}
                onChange={(e) => setReport(e.target.value as ExportReportKind)}
              >
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {REPORT_NAMES[k]}
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              <label className="mc-label" htmlFor="exp-format">
                Format
              </label>
              <SelectField
                id="exp-format"
                className="mc-input"
                value={effectiveFormat}
                disabled={csvOnly}
                onChange={(e) => setFormat(e.target.value as ExportFormat)}
              >
                <option value="csv">CSV (spreadsheet)</option>
                {csvOnly ? null : <option value="pdf">PDF</option>}
              </SelectField>
            </div>
            {undated ? null : (
              <>
                <div>
                  <label className="mc-label" htmlFor="exp-from">
                    From
                  </label>
                  <input
                    id="exp-from"
                    type="date"
                    className="mc-input"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mc-label" htmlFor="exp-to">
                    To
                  </label>
                  <input
                    id="exp-to"
                    type="date"
                    className="mc-input"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
              </>
            )}
            {!wholeHospital && branches.length > 0 ? (
              <div>
                <label className="mc-label" htmlFor="exp-location">
                  Branch
                </label>
                <SelectField
                  id="exp-location"
                  className="mc-input"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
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
            {report === "alert_response" ? (
              <div>
                <label className="mc-label" htmlFor="exp-group">
                  Group by
                </label>
                <SelectField
                  id="exp-group"
                  className="mc-input"
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value as GroupBy)}
                >
                  {GROUPS.map((g) => (
                    <option key={g.value} value={g.value}>
                      {g.label}
                    </option>
                  ))}
                </SelectField>
              </div>
            ) : null}
            <button
              type="submit"
              className="mc-btn"
              disabled={request.isPending || Boolean(problem)}
            >
              {request.isPending ? "Asking…" : "Build file"}
            </button>
          </form>
          <p className="mc-hint">
            {undated
              ? "This one describes the hospital as it is now, so it has no date range."
              : "Leave the dates empty for the last six months."}
            {csvOnly
              ? " The access log covers the whole hospital and is a CSV for a spreadsheet or an auditor."
              : ""}
            {isHospitalAdmin
              ? ""
              : " The patient list, access log and consent report are for hospital administrators."}
          </p>
          {problem ? (
            <p className="mc-field-error" role="alert">
              {problem}
            </p>
          ) : null}
          {request.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {reportErrorText(request.error)}
            </p>
          ) : null}
          {request.isSuccess ? (
            <p className="mc-alert mc-alert-success" role="status">
              Your file is being built. It will appear below when it is ready.
            </p>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Your files</h2>
            <p className="mc-card-sub">Newest first.</p>
          </div>
        </CardHeader>
        <CardBody>
          {list.isPending ? (
            <div className="mc-rows">
              <RowSkeleton count={3} variant="plain" />
            </div>
          ) : list.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {reportErrorText(list.error)}
            </p>
          ) : rows.length === 0 ? (
            <EmptyState
              title="No files yet"
              text="Ask for a report above and it will appear here."
            />
          ) : (
            <>
              <div className="mc-rows">
                {rows.map((r) => (
                  <ExportRow key={r.id} row={r} />
                ))}
              </div>
              <Pager
                page={list.data.page}
                totalPages={list.data.total_pages}
                count={list.data.count}
                onPage={setPage}
              />
            </>
          )}
        </CardBody>
      </Card>
    </>
  );
}
