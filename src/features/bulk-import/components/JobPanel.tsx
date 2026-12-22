"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { formatZoned } from "@/shared/lib/zoned";
import { Check, Download, X } from "lucide-react";

import { Panel } from "@/features/reports/components/Panel";
import { ShareRows } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";

import { bulkImportApi } from "../api";
import { useImport } from "../hooks";
import type { ImportJob, ImportRow } from "../types";
import {
  KIND_LABEL,
  ROW_STATUS,
  STATUS,
  countsText,
  emailText,
  fileExpired,
  problemRows,
  rowLines,
} from "../words";
import { RunModal } from "./RunModal";
import s from "./bulk.module.css";

function RowLine({ r }: { r: ImportRow }) {
  const lines = rowLines(r);
  const email = emailText(r.email_status);
  const good = r.status === "ok" || r.status === "created";
  return (
    <article className={s.row} aria-label={`Row ${r.row}`}>
      <span className="mc-dot" data-tone={good ? "soft" : "high"} aria-hidden>
        {good ? (
          <Check size={18} strokeWidth={2} />
        ) : (
          <X size={18} strokeWidth={2} />
        )}
      </span>
      <div>
        <b>
          Row {r.row}{" "}
          <span className={ROW_STATUS[r.status].badge}>
            {ROW_STATUS[r.status].label}
          </span>
        </b>
        {lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
        {email && <p className={s.faint}>{email}</p>}
      </div>
    </article>
  );
}

/** One import: what the check found, the rows to fix, and, for a clean file, the button that runs it. */
export function JobPanel({
  id,
  zone,
  onClose,
}: {
  id: string;
  zone: string | null;
  onClose: () => void;
}) {
  const q = useImport(id);
  const [running, setRunning] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const report = useMutation({
    mutationFn: () => bulkImportApi.downloadReport(id),
  });

  if (q.isPending) return <Loader kind="report" label="Loading the import" />;
  if (q.isError) {
    return (
      <p className="mc-alert mc-alert-error" role="alert">
        {refusalMessages(q.error, "Could not load this import.").join(" ")}
      </p>
    );
  }
  const job: ImportJob = q.data;
  const all = job.report.rows;
  const problems = problemRows(all);
  const shown = showAll ? all : problems;
  const expired = fileExpired(job);
  const stage = job.ran_at ? "Result of the import" : "Result of the check";

  return (
    <>
      {notice && (
        <p
          className="mc-alert mc-alert-success"
          role="status"
          style={{ marginBottom: 16 }}
        >
          {notice}
        </p>
      )}
      <Panel
        title={`${KIND_LABEL[job.kind]}${job.original_filename ? ` · ${job.original_filename}` : ""}`}
        note={
          <>
            <span className={STATUS[job.status].badge}>
              {STATUS[job.status].label}
            </span>{" "}
            {job.ran_at
              ? `Ran ${formatZoned(job.ran_at, zone)}`
              : `Uploaded ${formatZoned(job.created_at, zone)}`}
          </>
        }
        controls={
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={onClose}
          >
            Close
          </button>
        }
      >
        <h3 className="mc-label">{stage}</h3>
        <p className={s.counts}>{countsText(job)}</p>
        {all.length > 0 && (
          <ShareRows
            label={stage}
            slices={
              job.ran_at
                ? [
                    {
                      key: "made",
                      label: job.kind === "staff" ? "Invited" : "Registered",
                      value: job.created_count,
                      tone: "main",
                    },
                    {
                      key: "failed",
                      label: "Not imported",
                      value: job.failed_count,
                      tone: "ink",
                    },
                  ]
                : [
                    {
                      key: "valid",
                      label: "Without a problem",
                      value: job.valid_count,
                      tone: "main",
                    },
                    {
                      key: "errors",
                      label: "To fix",
                      value: job.error_count,
                      tone: "ink",
                    },
                  ]
            }
          />
        )}
        {all.length === 0 && (
          <p className="mc-hint">The report holds no rows.</p>
        )}
        {all.length > 0 && problems.length === 0 && (
          <p className="mc-hint">No row has a problem.</p>
        )}
        {shown.length > 0 && (
          <div className={s.rows}>
            {shown.map((r) => (
              <RowLine key={r.row} r={r} />
            ))}
          </div>
        )}
        {all.length > problems.length && problems.length > 0 && (
          <label className="mc-check" style={{ marginTop: 12 }}>
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
            />
            Show the rows without a problem too
          </label>
        )}
        {all.length > 0 && problems.length === 0 && (
          <label className="mc-check" style={{ marginTop: 12 }}>
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
            />
            Show every row
          </label>
        )}
        <p className="mc-hint" style={{ marginTop: 12 }}>
          The report holds row numbers and messages only, never a name, number
          or address from your file.
        </p>

        {job.status === "invalid" && (
          <p className="mc-hint">
            Nothing was created. Fix the rows above in your file and upload it
            again.
          </p>
        )}
        {job.can_run && !expired && job.file_expires_at && (
          <p className="mc-hint">
            The checked file is kept until{" "}
            {formatZoned(job.file_expires_at, zone)}; after that it has to be
            uploaded again.
          </p>
        )}
        {job.can_run && expired && (
          <p className="mc-alert mc-alert-notice">
            The checked file has expired. Upload it again to run it.
          </p>
        )}

        {report.isError && (
          <p
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {refusalMessages(
              report.error,
              "Could not download the report."
            ).join(" ")}
          </p>
        )}
        <div className="mc-modal-foot">
          <button
            type="button"
            className="mc-btn-ghost"
            disabled={report.isPending}
            onClick={() => report.mutate()}
          >
            <Download size={16} strokeWidth={1.9} aria-hidden />
            {report.isPending ? "Preparing…" : "Download the report"}
          </button>
          {job.can_run && (
            <button
              type="button"
              className="mc-btn"
              disabled={expired}
              onClick={() => setRunning(true)}
            >
              Run the import
            </button>
          )}
        </div>
      </Panel>
      {running && (
        <RunModal
          job={job}
          onClose={() => setRunning(false)}
          onDone={(ran) => {
            setRunning(false);
            setShowAll(false);
            setNotice(
              ran.failed_count > 0
                ? `The import ran: ${ran.created_count} created, ${ran.failed_count} not imported. The rows that were refused are listed below.`
                : `The import ran: all ${ran.created_count} created.`
            );
          }}
        />
      )}
    </>
  );
}
