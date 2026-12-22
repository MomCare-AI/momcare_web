"use client";

import { useState } from "react";
import { Download } from "lucide-react";

import { complianceApi } from "@/features/platform-admin/compliance/api";
import type {
  ActivityExport,
  ActivityExportFilters,
} from "@/features/platform-admin/compliance/types";

/** The activity log, as the filters currently show it, as a CSV file behind a short signed link. The export is itself written in the log. */
export function ExportActivity({
  filters,
}: {
  filters: ActivityExportFilters;
}) {
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "working" }
    | { kind: "ready"; file: ActivityExport }
    | { kind: "error"; message: string }
  >({ kind: "idle" });

  const run = async () => {
    setState({ kind: "working" });
    try {
      setState({
        kind: "ready",
        file: await complianceApi.exportActivity(filters),
      });
    } catch (e) {
      setState({
        kind: "error",
        message: e instanceof Error ? e.message : "The file could not be made.",
      });
    }
  };

  return (
    <div
      style={{
        display: "flex",
        gap: 10,
        alignItems: "center",
        flexWrap: "wrap",
      }}
    >
      <button
        type="button"
        className="mc-btn-ghost"
        disabled={state.kind === "working"}
        onClick={() => void run()}
      >
        <Download size={16} strokeWidth={2} aria-hidden />
        {state.kind === "working" ? "Making the file…" : "Export as CSV"}
      </button>
      {state.kind === "ready" && (
        <span
          style={{
            display: "inline-flex",
            gap: 8,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <a
            className="mc-link"
            href={state.file.download.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open {state.file.download.filename || "file"}
          </a>
          <span className="mc-hint" style={{ margin: 0 }}>
            {state.file.rows.toLocaleString("en-US")} rows
            {state.file.truncated
              ? ", cut at 50,000: narrow the filters to get the rest"
              : ""}
            . The link works for{" "}
            {Math.max(1, Math.round(state.file.download.expires_in / 60))} min.
          </span>
        </span>
      )}
      {state.kind === "error" && (
        <span className="mc-field-error" role="alert">
          {state.message}
        </span>
      )}
    </div>
  );
}
