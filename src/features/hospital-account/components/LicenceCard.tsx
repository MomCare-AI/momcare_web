"use client";

import { useRef, useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useLicence, useUploadLicence } from "../hooks";
import {
  LICENCE_ACCEPT,
  licenceProblem,
  linkMinutes,
  uploadedText,
} from "../words";

/**
 * The scan of the hospital's licence. Members can open it; the administrator can replace it.
 * The server checks the bytes (JPEG, PNG, WebP or PDF) and makes the link, which works for a few minutes
 * and is written to the audit log.
 */
export function LicenceCard({ zone }: { zone: string | null }) {
  const scan = useLicence();
  const upload = useUploadLicence();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const send = () => {
    const p = licenceProblem(file);
    setProblem(p);
    if (p || !file) return;
    upload.mutate(file, {
      onSuccess: () => {
        setFile(null);
        if (input.current) input.current.value = "";
      },
    });
  };

  const data = scan.data;
  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Licence scan</h2>
          <p className="mc-card-sub">
            The scan MomCare checked when your hospital was approved. Opening it
            is recorded in the audit log.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {scan.isPending && <RowSkeleton count={1} />}
        {scan.isError && (
          <p className="mc-alert mc-alert-error" role="alert">
            {refusalMessages(
              scan.error,
              "Could not load the licence scan."
            ).join(" ")}
          </p>
        )}
        {data && (
          <>
            <p
              style={{
                margin: "0 0 8px",
                fontSize: 14,
                color: "var(--c-ink)",
              }}
            >
              {uploadedText(data.uploaded_at, zone)}
            </p>
            {data.link && (
              <p
                style={{
                  margin: "0 0 14px",
                  display: "flex",
                  gap: 8,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <a
                  className="mc-link"
                  href={data.link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open {data.link.filename || "the scan"}
                </a>
                <span className="mc-hint" style={{ margin: 0 }}>
                  link works for {linkMinutes(data.link.expires_in)} min
                </span>
              </p>
            )}

            <label className="mc-label" htmlFor="licence-file">
              {data.uploaded ? "Replace the scan" : "Upload the scan"}
            </label>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                alignItems: "center",
              }}
            >
              <input
                id="licence-file"
                ref={input}
                className="min-w-0 max-w-full text-[13px] text-[var(--c-body)] file:mr-3 file:cursor-pointer file:rounded-[var(--r-control)] file:border file:border-solid file:border-[var(--c-border-control)] file:bg-[var(--c-card)] file:px-3 file:py-1.5 file:text-[13px] file:font-semibold file:text-[var(--c-ink)] file:transition-colors file:duration-150 hover:file:bg-[var(--c-ground)]"
                type="file"
                accept={LICENCE_ACCEPT}
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  setProblem(null);
                  upload.reset();
                }}
              />
              <button
                type="button"
                className="mc-btn"
                disabled={upload.isPending}
                onClick={send}
              >
                {upload.isPending
                  ? "Uploading…"
                  : data.uploaded
                    ? "Replace"
                    : "Upload"}
              </button>
            </div>
            <p className="mc-hint">
              JPEG, PNG, WebP or PDF, up to 10 MB. The new scan replaces the one
              on file.
            </p>
            {problem && (
              <p className="mc-alert mc-alert-error" role="alert">
                {problem}
              </p>
            )}
            {upload.isError && (
              <p className="mc-alert mc-alert-error" role="alert">
                {refusalMessages(
                  upload.error,
                  "Could not upload the scan."
                ).join(" ")}
              </p>
            )}
            {upload.isSuccess && (
              <p className="mc-alert mc-alert-success" role="status">
                The scan was saved.
              </p>
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
}
