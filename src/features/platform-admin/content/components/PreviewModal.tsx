"use client";

import { useEffect, useState } from "react";

import { usePreviewVersion } from "@/features/platform-admin/content/hooks";
import type { ContentVersion } from "@/features/platform-admin/content/types";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";

import { PayloadView } from "./PayloadView";
import { SelectField } from "@/shared/ui/SelectField";

const LANGUAGE_NAME: Record<string, string> = { en: "English", ur: "Urdu" };

/** How a version would be served, rendered by the server. Changes nothing. */
export function PreviewModal({
  version,
  languages,
  onClose,
}: {
  version: ContentVersion;
  languages: string[];
  onClose: () => void;
}) {
  const preview = usePreviewVersion(version.type, version.key);
  const [language, setLanguage] = useState(languages[0] ?? "en");
  const { mutate } = preview;

  useEffect(() => {
    mutate({ id: version.id, language });
  }, [mutate, version.id, language]);

  const rendered = preview.data?.rendered;
  const context = rendered?.sample_context as
    Record<string, unknown> | undefined;
  const shown = rendered
    ? Object.fromEntries(
        Object.entries(rendered).filter(
          ([k]) =>
            ![
              "sample_context",
              "placeholders",
              "required_placeholders",
            ].includes(k)
        )
      )
    : null;

  return (
    <Modal
      open
      onClose={onClose}
      title={`Preview of version ${version.number}`}
      subtitle="How it would be served. Nothing is changed by looking."
    >
      {languages.length > 1 && (
        <div style={{ marginBottom: 14 }}>
          <label className="mc-label" htmlFor="pv-language">
            Language
          </label>
          <SelectField
            id="pv-language"
            className="mc-input"
            style={{ maxWidth: 200 }}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {languages.map((l) => (
              <option key={l} value={l}>
                {LANGUAGE_NAME[l] ?? l}
              </option>
            ))}
          </SelectField>
        </div>
      )}
      {preview.isPending ? (
        <Loader size="sm" label="Rendering" />
      ) : preview.isError ? (
        <div className="mc-alert mc-alert-error" role="alert">
          {preview.error.message}
        </div>
      ) : (
        shown && (
          <>
            <PayloadView payload={shown} />
            {context && (
              <p className="mc-hint" style={{ marginTop: 14 }}>
                Filled in with sample values:{" "}
                {Object.entries(context)
                  .map(([k, v]) => `${k} = ${String(v)}`)
                  .join(", ")}
                .
              </p>
            )}
          </>
        )
      )}
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
