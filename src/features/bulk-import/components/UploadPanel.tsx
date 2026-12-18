"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";

import { bulkImportApi } from "../api";
import { useUploadImport } from "../hooks";
import type { ImportJob, ImportKind, ImportTemplates } from "../types";
import { KIND_OPTIONS, fileProblem, sizeText } from "../words";
import { SelectField } from "@/shared/ui/SelectField";

/** Choose what the file holds, take the template, and send the file to be checked. Nothing is created yet. */
export function UploadPanel({
  templates,
  onUploaded,
}: {
  templates: ImportTemplates | undefined;
  onUploaded: (job: ImportJob) => void;
}) {
  const [kind, setKind] = useState<ImportKind>("staff");
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadImport();
  const template = useMutation({
    mutationFn: () => bulkImportApi.downloadTemplate(kind),
  });
  const columns = templates?.kinds.find((k) => k.kind === kind)?.columns ?? [];
  const limits = templates?.limits;

  const send = () => {
    const p = fileProblem(file, limits?.max_bytes ?? 1024 * 1024);
    setProblem(p);
    if (p || !file) return;
    upload.mutate(
      { kind, file },
      {
        onSuccess: (job) => {
          setFile(null);
          if (input.current) input.current.value = "";
          onUploaded(job);
        },
      }
    );
  };

  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Upload a file</h2>
          <p className="mc-card-sub">
            The file is checked first. Nothing is created until you run a file
            with no errors.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "flex-end",
            marginBottom: 16,
          }}
        >
          <div>
            <label className="mc-label" htmlFor="bi-kind">
              What the file holds
            </label>
            <SelectField
              id="bi-kind"
              className="mc-input"
              value={kind}
              onChange={(e) => setKind(e.target.value as ImportKind)}
            >
              {KIND_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </div>
          <button
            type="button"
            className="mc-btn-ghost"
            disabled={template.isPending}
            onClick={() => template.mutate()}
          >
            {template.isPending ? "Preparing…" : "Download the template"}
          </button>
        </div>
        {template.isError && (
          <p className="mc-alert mc-alert-error" role="alert">
            {refusalMessages(
              template.error,
              "Could not download the template."
            ).join(" ")}
          </p>
        )}

        {columns.length > 0 && (
          <div
            className="rounded-[var(--r-control)] border border-[var(--c-border-soft)] bg-[var(--c-ground)] px-4 py-3"
            style={{ marginBottom: 16 }}
          >
            <h3 className="mc-label" style={{ marginBottom: 6 }}>
              Columns in the file
            </h3>
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                fontSize: 13,
                lineHeight: 1.6,
                color: "var(--c-body)",
              }}
            >
              {columns.map((c) => (
                <li key={c.name}>
                  <code className="font-semibold text-[var(--c-ink)]">
                    {c.name}
                  </code>{" "}
                  {c.required ? <strong>(required)</strong> : "(optional)"}:{" "}
                  {c.description}
                </li>
              ))}
            </ul>
          </div>
        )}
        {limits && (
          <p className="mc-hint">
            A CSV file saved as {limits.encoding}, at most {limits.max_rows}{" "}
            rows and {sizeText(limits.max_bytes)}. Where a column takes several
            values, separate them with &ldquo;{limits.list_separator}&rdquo;.
          </p>
        )}
        {templates && templates.notes.length > 0 && (
          <ul
            className="mc-hint"
            style={{ margin: "0 0 16px", paddingLeft: 18, lineHeight: 1.6 }}
          >
            {templates.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}

        <label className="mc-label" htmlFor="bi-file">
          The CSV file <span className="mc-req">*</span>
        </label>
        <input
          ref={input}
          id="bi-file"
          type="file"
          accept=".csv,text/csv"
          className="mc-input"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setProblem(null);
          }}
        />
        {problem && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {problem}
          </div>
        )}
        {upload.isError && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {refusalMessages(upload.error, "Could not upload the file.").map(
              (m) => (
                <div key={m}>{m}</div>
              )
            )}
          </div>
        )}
        <div
          style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}
        >
          <button
            type="button"
            className="mc-btn"
            disabled={upload.isPending}
            onClick={send}
          >
            {upload.isPending ? "Checking…" : "Check the file"}
          </button>
        </div>
      </CardBody>
    </Card>
  );
}
