"use client";

import { useState, type ReactNode } from "react";

import { Panel } from "@/features/reports/components/Panel";
import { formatDate } from "@/shared/lib/formatDateTime";
import { Loader } from "@/shared/ui/Loader";
import { BoundsError } from "../api";
import {
  useBoundHistory,
  useDataBounds,
  useSaveBounds,
} from "../hooks/useDataBounds";
import { buildBoundsPayload, type BoundEdits } from "../payload";
import type { BoundScope, BoundSourceLevel, EffectiveBound } from "../types";
import { RangeRuler, RulerKey } from "./RangeRuler";
import s from "./bounds.module.css";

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

/** The line as it would be with the number being typed; an empty or half-typed one keeps the saved line. */
function sideOf(
  edit: BoundEdits[string] | undefined,
  side: "min" | "max",
  b: EffectiveBound
): number | null {
  const saved = side === "min" ? b.normal_min : b.normal_max;
  const typed = Number(edit?.[side] || NaN);
  return edit && !edit.reset && Number.isFinite(typed) ? typed : saved;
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
  controls,
}: {
  scope: BoundScope;
  canEdit: boolean;
  title?: string;
  /** The page's own choices (which branch), beside the title. */
  controls?: ReactNode;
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
    <Panel
      title={title}
      note="Readings outside the normal range are flagged. The urgent lines are fixed by the platform."
      controls={
        <>
          {rows.length > 0 && <RulerKey />}
          {controls}
        </>
      }
      flush
    >
      <p className={`mc-alert mc-alert-notice ${s.warning}`}>
        These limits come from published guidelines and have not been reviewed
        by an obstetrician; agree any change with your clinical lead.
      </p>
      {isPending && <Loader kind="pulse" label="Loading ranges…" />}
      {error && (
        <p className={`mc-alert mc-alert-error ${s.warning}`} role="alert">
          {error instanceof Error
            ? error.message
            : "Could not load the ranges."}
        </p>
      )}
      {rows.length > 0 && (
        <form onSubmit={submit}>
          <div className="mc-dtable-wrap">
            <table className={`mc-dtable ${s.table}`} aria-label={title}>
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
                  const error = localErrors[b.metric] ?? serverErrors[b.metric];
                  const minId = `${b.metric}-min`;
                  const maxId = `${b.metric}-max`;
                  return (
                    <tr key={b.metric}>
                      <td>
                        <span className={s.measure}>{b.label}</span>{" "}
                        <span className="mc-unit">({b.unit})</span>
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
                            b.platform_normal_min === null ? "not checked" : ""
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
                            b.platform_normal_max === null ? "not checked" : ""
                          }
                          onChange={(e) => setSide(b, "max", e.target.value)}
                        />
                      </td>
                      <td className={s.urgent}>
                        <RangeRuler
                          min={sideOf(edit, "min", b)}
                          max={sideOf(edit, "max", b)}
                          urgentBelow={b.severe_low}
                          urgentFrom={b.severe_high}
                        />
                        <span>{severeText(b)}</span>
                      </td>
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
                              className="mc-btn-ghost mc-btn-sm"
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
                              className="mc-btn-ghost mc-btn-sm"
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
            <div className={s.save}>
              <div>
                <label
                  className="mc-label"
                  htmlFor={`bounds-reason-${scope.level}`}
                >
                  Reason for the change ({LEVEL_NOUN[scope.level]})
                </label>
                <textarea
                  id={`bounds-reason-${scope.level}`}
                  className="mc-input"
                  rows={1}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Kept in the change history"
                />
              </div>
              <button
                type="submit"
                className="mc-btn"
                disabled={!hasChange || reason.trim() === "" || save.isPending}
              >
                {save.isPending ? "Saving…" : "Save changes"}
              </button>
              {save.isError && (
                <p className="mc-alert mc-alert-error" role="alert">
                  {save.error instanceof Error
                    ? save.error.message
                    : "Could not save."}
                </p>
              )}
              {save.isSuccess && !dirty && (
                <p className="mc-alert mc-alert-success" role="status">
                  Ranges saved.
                </p>
              )}
            </div>
          )}
        </form>
      )}

      {(history.data?.length ?? 0) > 0 && (
        <div className={s.changes}>
          <h3>Recent changes</h3>
          <ul>
            {history.data!.map((c) => (
              <li key={c.id}>
                {formatDate(c.changed_at)} · {c.changed_by_name ?? "Someone"} ·{" "}
                {rows.find((b) => b.metric === c.metric)?.label ?? c.metric}:{" "}
                {c.old_min === null && c.old_max === null
                  ? "the inherited range"
                  : `${shown(c.old_min) || "—"}–${shown(c.old_max) || "—"}`}{" "}
                →{" "}
                {c.new_min === null && c.new_max === null
                  ? "reset"
                  : `${shown(c.new_min) || "—"}–${shown(c.new_max) || "—"}`}{" "}
                ({c.reason})
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
