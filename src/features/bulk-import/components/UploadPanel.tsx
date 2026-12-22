"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Download, FileSearch } from "lucide-react";

import { FilePick } from "@/features/document-prefill/components/FilePick";
import {
  NoFigures,
  Panel,
  PanelRow,
} from "@/features/reports/components/Panel";

import { bulkImportApi } from "../api";
import { useUploadImport } from "../hooks";
import type { ImportJob, ImportKind, ImportTemplates } from "../types";
import { KIND_OPTIONS, fileProblem, sizeText } from "../words";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./bulk.module.css";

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
    <PanelRow>
      <Panel
        title="Upload a file"
        note="The file is checked first. Nothing is created until you run a file with no errors."
      >
        <ol className={s.steps}>
          <li>
            <span className={s.step} aria-hidden>
              1
            </span>
            <div className={s.stepBody}>
              <div className={s.kind}>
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
                  <Download size={16} strokeWidth={1.9} aria-hidden />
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
            </div>
          </li>
          <li>
            <span className={s.step} aria-hidden>
              2
            </span>
            <div className={s.stepBody}>
              <FilePick
                id="bi-file"
                label="The CSV file"
                required
                accept=".csv,text/csv"
                file={file}
                inputRef={input}
                prompt="Choose the CSV file or drop it here"
                onFile={(next) => {
                  setFile(next);
                  setProblem(null);
                }}
              />
              {limits && (
                <p className="mc-hint">
                  A CSV file saved as {limits.encoding}, at most{" "}
                  {limits.max_rows} rows and {sizeText(limits.max_bytes)}. Where
                  a column takes several values, separate them with &ldquo;
                  {limits.list_separator}&rdquo;.
                </p>
              )}
            </div>
          </li>
          <li>
            <span className={s.step} aria-hidden>
              3
            </span>
            <div className={s.stepBody}>
              {problem && (
                <div className="mc-alert mc-alert-error" role="alert">
                  {problem}
                </div>
              )}
              {upload.isError && (
                <div className="mc-alert mc-alert-error" role="alert">
                  {refusalMessages(
                    upload.error,
                    "Could not upload the file."
                  ).map((m) => (
                    <div key={m}>{m}</div>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="mc-btn"
                disabled={upload.isPending}
                onClick={send}
              >
                <FileSearch size={17} strokeWidth={1.9} aria-hidden />
                {upload.isPending ? "Checking…" : "Check the file"}
              </button>
            </div>
          </li>
        </ol>
        {templates && templates.notes.length > 0 && (
          <ul className={s.notes}>
            {templates.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Columns in the file" level={3}>
        {columns.length === 0 ? (
          <NoFigures>The columns could not be loaded.</NoFigures>
        ) : (
          <ul className={s.columns}>
            {columns.map((c) => (
              <li key={c.name} data-required={c.required ? "true" : undefined}>
                <code>{c.name}</code>{" "}
                {c.required ? <strong>(required)</strong> : "(optional)"}:{" "}
                <span>{c.description}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PanelRow>
  );
}
