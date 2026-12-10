"use client";

import { useState } from "react";

import { PlatformApiError } from "@/features/platform-admin/api";
import {
  changedFields,
  editableFields,
  fromForm,
  newHelplineLine,
  toForm,
  type FieldSpec,
  type FormValues,
} from "@/features/platform-admin/content/fields";
import { useContentActions } from "@/features/platform-admin/content/hooks";
import type {
  ContentKeyDetail,
  ContentKeyRow,
  ContentKind,
  ContentVersion,
  HelplineLine,
} from "@/features/platform-admin/content/types";
import { Modal } from "@/shared/ui/Modal";

const MAX_LINES = 5;

// The server's limits (content kinds' checks), so a box stops where the check would
// refuse. A kind may allow less than these (a tip title is 120, a consent title 150): the
// server still checks each draft on save and names its own limit.
const HELPLINE_MAX = { name: 100, number: 30, hours: 100, note: 200 } as const;
const LINE_MAX: Record<string, number> = {
  version: 32,
  subject: 200,
  label_en: 120,
  label_ur: 120,
  title_en: 150,
  title_ur: 150,
  source_name: 200,
  source_url: 300,
};

function Lines({
  value,
  onChange,
  errors,
}: {
  value: HelplineLine[];
  onChange: (v: HelplineLine[]) => void;
  errors: string[];
}) {
  const set = (i: number, patch: Partial<HelplineLine>) =>
    onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {value.map((l, i) => (
        <div
          key={i}
          style={{
            display: "grid",
            gap: 8,
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            padding: 10,
            border: "1px solid var(--c-border, #e2e8f0)",
            borderRadius: 10,
          }}
        >
          {(
            [
              ["name", "Name"],
              ["number", "Number"],
              ["hours", "Hours"],
              ["note", "Note"],
            ] as const
          ).map(([field, label]) => (
            <div key={field}>
              <label className="mc-label" htmlFor={`line-${i}-${field}`}>
                {label} (line {i + 1})
              </label>
              <input
                maxLength={HELPLINE_MAX[field]}
                id={`line-${i}-${field}`}
                className="mc-input"
                value={l[field]}
                onChange={(e) => set(i, { [field]: e.target.value })}
              />
            </div>
          ))}
          {value.length > 1 && (
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              style={{ justifySelf: "start" }}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
            >
              Remove line {i + 1}
            </button>
          )}
        </div>
      ))}
      {value.length < MAX_LINES && (
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          style={{ justifySelf: "start" }}
          onClick={() => onChange([...value, newHelplineLine()])}
        >
          Add a number
        </button>
      )}
      {errors.map((m) => (
        <span key={m} className="mc-field-error">
          {m}
        </span>
      ))}
    </div>
  );
}

function Field({
  spec,
  value,
  onChange,
  errors,
}: {
  spec: FieldSpec;
  value: FormValues[string];
  onChange: (v: FormValues[string]) => void;
  errors: string[];
}) {
  const id = `cf-${spec.name}`;
  if (spec.kind === "bool") {
    return (
      <div>
        <label className="mc-check" htmlFor={id}>
          <input
            id={id}
            type="checkbox"
            checked={value === true}
            onChange={(e) => onChange(e.target.checked)}
          />
          {spec.label}
        </label>
        {errors.map((m) => (
          <span key={m} className="mc-field-error">
            {m}
          </span>
        ))}
      </div>
    );
  }
  return (
    <div>
      {spec.kind === "lines" ? (
        <>
          <div className="mc-label">{spec.label}</div>
          <Lines
            value={value as HelplineLine[]}
            onChange={onChange}
            errors={errors}
          />
        </>
      ) : (
        <>
          <label className="mc-label" htmlFor={id}>
            {spec.label}
          </label>
          {spec.kind === "text" ? (
            <textarea
              id={id}
              className="mc-input"
              rows={5}
              dir={spec.rtl ? "rtl" : undefined}
              value={String(value ?? "")}
              onChange={(e) => onChange(e.target.value)}
            />
          ) : (
            <input
              maxLength={spec.kind === "int" ? 6 : (LINE_MAX[spec.name] ?? 300)}
              id={id}
              className="mc-input"
              type={
                spec.kind === "int"
                  ? "number"
                  : spec.kind === "date"
                    ? "date"
                    : "text"
              }
              dir={spec.rtl ? "rtl" : undefined}
              value={String(value ?? "")}
              onChange={(e) => onChange(e.target.value)}
            />
          )}
          {spec.hint && <span className="mc-hint">{spec.hint}</span>}
          {errors.map((m) => (
            <span key={m} className="mc-field-error">
              {m}
            </span>
          ))}
        </>
      )}
    </div>
  );
}

/**
 * Writes a new draft of a piece of content, or edits a draft. Only the fields
 * that changed are sent; the server copies the rest from what is served now,
 * so every stored version is complete. Nothing is served until it is approved
 * and published.
 */
export function VersionEditor({
  kind,
  keyName,
  detail,
  keyRow,
  version,
  onClose,
  onSaved,
}: {
  kind: ContentKind;
  keyName: string;
  detail: ContentKeyDetail | null;
  keyRow?: ContentKeyRow;
  /** Omit to write a new one. */
  version?: ContentVersion;
  onClose: () => void;
  onSaved: (saved: ContentVersion) => void;
}) {
  const actions = useContentActions(kind.type, keyName);
  const base = version
    ? version.payload
    : (detail?.effective ?? detail?.default ?? null);
  const specs = editableFields(
    kind.type,
    kind.fields,
    base ?? detail?.default ?? null
  );
  const [values, setValues] = useState<FormValues>(() => {
    const initial = toForm(specs, base);
    // A new consent wording must carry a new version id, so the old one is not offered back.
    if (!version && kind.type === "consent_text" && "version" in initial)
      initial.version = "";
    return initial;
  });
  const [note, setNote] = useState(version?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const pending = actions.create.isPending || actions.update.isPending;

  const errorsFor = (name: string) =>
    Object.entries(fieldErrors)
      .filter(([k]) => k === name || k.startsWith(`${name}.`))
      .flatMap(([k, msgs]) =>
        msgs.map((m) => (k === name ? m : `${k.slice(name.length + 1)}: ${m}`))
      );

  const submit = async () => {
    const payload = changedFields(base, fromForm(specs, values));
    if (Object.keys(payload).length === 0 && !note.trim()) {
      setError("Change something first.");
      return;
    }
    setError(null);
    setFieldErrors({});
    try {
      const saved = version
        ? await actions.update.mutateAsync({ id: version.id, payload, note })
        : await actions.create.mutateAsync({ payload, note });
      onSaved(saved);
    } catch (e) {
      if (e instanceof PlatformApiError && Object.keys(e.fields).length > 0) {
        setFieldErrors(e.fields);
        setError("Some fields need another look.");
      } else {
        setError(e instanceof Error ? e.message : "Could not save the draft.");
      }
    }
  };

  const placeholders = keyRow?.placeholders
    ? Object.entries(keyRow.placeholders)
    : [];
  const required = keyRow?.required_placeholders ?? [];

  return (
    <Modal
      open
      onClose={onClose}
      title={version ? `Edit draft ${version.number}` : "Write a new version"}
      subtitle={`${kind.label}: ${keyRow?.label ?? keyName}. It is saved as a draft and changes nothing until it is approved and published.`}
    >
      <div style={{ display: "grid", gap: 14 }}>
        {placeholders.length > 0 && (
          <div className="mc-hint" style={{ margin: 0 }}>
            Slots you can use, written in braces:{" "}
            {placeholders
              .map(
                ([name, what]) =>
                  `{${name}}${required.includes(name) ? " (required)" : ""}${what ? `, ${what}` : ""}`
              )
              .join("; ")}
            .
          </div>
        )}
        {specs.map((spec) => (
          <Field
            key={spec.name}
            spec={spec}
            value={values[spec.name]}
            onChange={(v) => setValues((s) => ({ ...s, [spec.name]: v }))}
            errors={errorsFor(spec.name)}
          />
        ))}
        <div>
          <label className="mc-label" htmlFor="cf-note">
            Note
          </label>
          <textarea
            id="cf-note"
            className="mc-input"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <span className="mc-hint">Why this change. Optional.</span>
        </div>
      </div>

      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 18,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={pending}
          onClick={() => void submit()}
        >
          {pending ? "Saving…" : version ? "Save draft" : "Save as draft"}
        </button>
      </div>
    </Modal>
  );
}
