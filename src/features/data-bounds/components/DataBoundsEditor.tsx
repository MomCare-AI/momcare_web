"use client";

import { useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { BoundsError } from "../api";
import {
  useBoundHistory,
  useDataBounds,
  useSaveBounds,
} from "../hooks/useDataBounds";
import { buildBoundsPayload, type BoundEdits } from "../payload";
import type { BoundScope, BoundSourceLevel, EffectiveBound } from "../types";

const SOURCE_LABEL: Record<BoundSourceLevel, string> = {
  platform: "Platform default",
  organization: "Hospital",
  location: "Branch",
  patient: "This patient",
};

const LEVEL_NOUN: Record<BoundScope["level"], string> = {
  organization: "the whole hospital",
  location: "this branch",
  patient: "this patient",
};

function severeText(b: EffectiveBound): string {
  const parts: string[] = [];
  if (b.severe_low !== null) parts.push(`below ${b.severe_low}`);
  if (b.severe_high !== null) {
    parts.push(
      `${b.severe_high_operator === ">=" ? "at or above" : "above"} ${b.severe_high}`
    );
  }
  return parts.length ? `Urgent ${parts.join(" or ")}` : "—";
}

function shown(v: number | null): string {
  return v === null ? "" : String(v);
}

/**
 * The normal ranges the safety net compares readings against, for one level
 * (hospital, branch or patient). The urgent lines are the platform's and never
 * change here; only the normal range inside them can be narrowed.
 *
 * The platform lines and its default ranges are guideline-based builder
 * choices that an obstetrician has not reviewed, and the server only checks a
 * custom range for plausibility against them. A hospital's own clinical lead
 * must decide any change, which is why a reason is required.
 */
export function DataBoundsEditor({
  scope,
  canEdit,
  title = "Normal ranges",
}: {
  scope: BoundScope;
  canEdit: boolean;
  title?: string;
}) {
  const { data, isPending, error } = useDataBounds(scope);
  const history = useBoundHistory(scope);
  const save = useSaveBounds(scope);
  const [edits, setEdits] = useState<BoundEdits>({});
  const [reason, setReason] = useState("");
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  const rows = data?.results ?? [];
  const serverErrors =
    save.error instanceof BoundsError ? save.error.byMetric : {};
  const dirty = Object.keys(edits).length > 0;
  const hasChange = buildBoundsPayload(rows, edits).bounds.length > 0;

  const setSide = (b: EffectiveBound, side: "min" | "max", value: string) =>
    setEdits((e) => ({
      ...e,
      [b.metric]: {
        min: e[b.metric]?.min ?? shown(b.normal_min),
        max: e[b.metric]?.max ?? shown(b.normal_max),
        [side]: value.replace(/[^\d.]/g, "").slice(0, 7),
      },
    }));

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const { bounds, errors } = buildBoundsPayload(rows, edits);
    setLocalErrors(errors);
    if (Object.keys(errors).length > 0 || bounds.length === 0) return;
    save.mutate(
      { bounds, reason: reason.trim() },
      {
        onSuccess: () => {
          setEdits({});
          setReason("");
        },
      }
    );
  };

  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">{title}</h2>
          <p className="mc-card-sub">
            Readings outside the normal range are flagged. The urgent lines are
            fixed by the platform. These limits come from published guidelines
            and have not been reviewed by an obstetrician; agree any change with
            your clinical lead.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {isPending && (
          <div role="status">
            <span className="mc-sr-only">Loading ranges…</span>
            <div aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton
                  key={i}
                  className="h-9"
                  style={{
                    width: "100%",
                    marginBottom: 8,
                    borderRadius: "var(--r-control)",
                  }}
                />
              ))}
            </div>
          </div>
        )}
        {error && (
          <p className="mc-alert mc-alert-error">
            {error instanceof Error
              ? error.message
              : "Could not load the ranges."}
          </p>
        )}
        {rows.length > 0 && (
          <form onSubmit={submit}>
            <div className="mc-dtable-wrap">
              <table className="mc-dtable">
                <thead>
                  <tr>
                    <th>Measure</th>
                    <th>Normal from</th>
                    <th>Normal to</th>
                    <th>Urgent line</th>
                    <th>In use from</th>
                    {canEdit && <th aria-label="Actions" />}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((b) => {
                    const edit = edits[b.metric];
                    const error =
                      localErrors[b.metric] ?? serverErrors[b.metric];
                    const minId = `${b.metric}-min`;
                    const maxId = `${b.metric}-max`;
                    return (
                      <tr key={b.metric}>
                        <td>
                          {b.label} <span className="mc-unit">({b.unit})</span>
                          {error && (
                            <div className="mc-field-error" role="alert">
                              {error}
                            </div>
                          )}
                        </td>
                        <td>
                          <input
                            maxLength={8}
                            id={minId}
                            aria-label={`${b.label} normal from`}
                            className="mc-input"
                            inputMode="decimal"
                            disabled={
                              !canEdit ||
                              b.platform_normal_min === null ||
                              edit?.reset
                            }
                            value={edit ? edit.min : shown(b.normal_min)}
                            placeholder={
                              b.platform_normal_min === null
                                ? "not checked"
                                : ""
                            }
                            onChange={(e) => setSide(b, "min", e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            maxLength={8}
                            id={maxId}
                            aria-label={`${b.label} normal to`}
                            className="mc-input"
                            inputMode="decimal"
                            disabled={
                              !canEdit ||
                              b.platform_normal_max === null ||
                              edit?.reset
                            }
                            value={edit ? edit.max : shown(b.normal_max)}
                            placeholder={
                              b.platform_normal_max === null
                                ? "not checked"
                                : ""
                            }
                            onChange={(e) => setSide(b, "max", e.target.value)}
                          />
                        </td>
                        <td className="mc-hint">{severeText(b)}</td>
                        <td>
                          <span
                            className={`mc-badge ${b.is_custom ? "mc-badge-info" : "mc-badge-neutral"}`}
                          >
                            {SOURCE_LABEL[b.source_level]}
                          </span>
                        </td>
                        {canEdit && (
                          <td>
                            {b.source_level === scope.level && !edit?.reset && (
                              <button
                                type="button"
                                className="mc-btn-ghost"
                                onClick={() =>
                                  setEdits((e) => ({
                                    ...e,
                                    [b.metric]: {
                                      min: "",
                                      max: "",
                                      reset: true,
                                    },
                                  }))
                                }
                              >
                                Reset
                              </button>
                            )}
                            {edit && (
                              <button
                                type="button"
                                className="mc-btn-ghost"
                                onClick={() =>
                                  setEdits((e) => {
                                    const { [b.metric]: _drop, ...rest } = e;
                                    void _drop;
                                    return rest;
                                  })
                                }
                              >
                                Undo
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {canEdit && (
              <div style={{ marginTop: 14 }}>
                <label
                  className="mc-label"
                  htmlFor={`bounds-reason-${scope.level}`}
                >
                  Reason for the change ({LEVEL_NOUN[scope.level]})
                </label>
                <textarea
                  id={`bounds-reason-${scope.level}`}
                  className="mc-input"
                  rows={2}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Kept in the change history"
                />
                {save.isError && (
                  <p className="mc-alert mc-alert-error">
                    {save.error instanceof Error
                      ? save.error.message
                      : "Could not save."}
                  </p>
                )}
                {save.isSuccess && !dirty && (
                  <p className="mc-alert mc-alert-success">Ranges saved.</p>
                )}
                <div className="mc-actions" style={{ marginTop: 10 }}>
                  <button
                    type="submit"
                    className="mc-btn"
                    disabled={
                      !hasChange || reason.trim() === "" || save.isPending
                    }
                  >
                    {save.isPending ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}

        {(history.data?.length ?? 0) > 0 && (
          <div style={{ marginTop: 18 }}>
            <div className="mc-label">Recent changes</div>
            <ul className="mc-hint" style={{ margin: 0, paddingLeft: 18 }}>
              {history.data!.map((c) => (
                <li key={c.id}>
                  {new Date(c.changed_at).toLocaleDateString()} ·{" "}
                  {c.changed_by_name ?? "Someone"} · {c.metric}:{" "}
                  {shown(c.old_min) || "—"}–{shown(c.old_max) || "—"} →{" "}
                  {c.new_min === null && c.new_max === null
                    ? "reset"
                    : `${shown(c.new_min) || "—"}–${shown(c.new_max) || "—"}`}{" "}
                  ({c.reason})
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
