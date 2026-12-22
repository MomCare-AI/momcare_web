"use client";

import { useRef, useState } from "react";
import { FileBadge2 } from "lucide-react";

import { refusalMessages } from "@/core/api/request";
import { FilePick } from "@/features/document-prefill/components/FilePick";
import { Panel } from "@/features/reports/components/Panel";
import { Loader } from "@/shared/ui/Loader";

import { useLicence, useUploadLicence } from "../hooks";
import {
  LICENCE_ACCEPT,
  licenceProblem,
  linkMinutes,
  uploadedText,
} from "../words";
import s from "./account.module.css";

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
    <Panel
      title="Licence scan"
      note="The scan MomCare checked when your hospital was approved. Opening it is recorded in the audit log."
    >
      {scan.isPending && <Loader size="sm" label="Loading the scan" />}
      {scan.isError && (
        <p className="mc-alert mc-alert-error" role="alert">
          {refusalMessages(scan.error, "Could not load the licence scan.").join(
            " "
          )}
        </p>
      )}
      {data && (
        <>
          <div className={s.scan}>
            <span className="mc-dot" data-tone="soft" aria-hidden>
              <FileBadge2 size={21} strokeWidth={1.9} />
            </span>
            <p>{uploadedText(data.uploaded_at, zone)}</p>
            {data.link && (
              <span className={s.open}>
                <a
                  className="mc-btn-ghost mc-btn-sm"
                  href={data.link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open {data.link.filename || "the scan"}
                </a>
                <small>
                  link works for {linkMinutes(data.link.expires_in)} min
                </small>
              </span>
            )}
          </div>

          <div className={s.send}>
            <FilePick
              id="licence-file"
              label={data.uploaded ? "Replace the scan" : "Upload the scan"}
              accept={LICENCE_ACCEPT}
              file={file}
              inputRef={input}
              onFile={(next) => {
                setFile(next);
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
              {refusalMessages(upload.error, "Could not upload the scan.").join(
                " "
              )}
            </p>
          )}
          {upload.isSuccess && (
            <p className="mc-alert mc-alert-success" role="status">
              The scan was saved.
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
