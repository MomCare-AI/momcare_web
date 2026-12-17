"use client";

import { useState } from "react";

import { ComplianceTabs } from "@/features/platform-admin/compliance/components/ComplianceTabs";
import {
  useRetention,
  useSetRetention,
} from "@/features/platform-admin/compliance/hooks";
import type { RetentionRow } from "@/features/platform-admin/compliance/types";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

const SOURCE: Record<string, string> = {
  console: "Set here",
  environment: "From the server's settings",
  code: "Built in",
};

const period = (r: RetentionRow, v: number | null) =>
  v === null
    ? "No period"
    : `${v.toLocaleString("en-US")} ${r.unit ?? ""}`.trim();

function ChangeModal({
  row,
  onClose,
  onSaved,
}: {
  row: RetentionRow;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const set = useSetRetention();
  const [value, setValue] = useState(
    row.value === null ? "" : String(row.value)
  );
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const n = Number(value);
  const bad =
    !/^\d+$/.test(value.trim()) ||
    (row.minimum !== null && n < row.minimum) ||
    (row.maximum !== null && n > row.maximum);

  const send = async (next: number | null) => {
    setError(null);
    try {
      await set.mutateAsync({ key: row.key, value: next, reason });
      onSaved(
        next === null
          ? `${row.label} is back to the server's ${period(row, row.default)}.`
          : `${row.label} is now ${period(row, next)}.`
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "The period could not be changed."
      );
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Change: ${row.label}`}
      subtitle="It applies from the next run of the job that enforces it. A file already made keeps its own expiry. The change is written in the activity log with your reason."
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="mc-label" htmlFor="ret-value">
            Keep for ({row.unit})
          </label>
          <input
            maxLength={6}
            id="ret-value"
            className="mc-input"
            style={{ maxWidth: 160 }}
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <span className="mc-hint">
            Between {row.minimum} and {row.maximum} {row.unit}.
          </span>
        </div>
        <div>
          <label className="mc-label" htmlFor="ret-reason">
            Reason
          </label>
          <textarea
            id="ret-reason"
            className="mc-input"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <span className="mc-hint">Required. Kept in the activity log.</span>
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
          justifyContent: "space-between",
          gap: 10,
          marginTop: 18,
          flexWrap: "wrap",
        }}
      >
        {row.source === "console" ? (
          <button
            type="button"
            className="mc-btn-ghost"
            disabled={!reason.trim() || set.isPending}
            onClick={() => void send(null)}
          >
            Go back to {period(row, row.default)}
          </button>
        ) : (
          <span />
        )}
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="mc-btn"
            disabled={bad || !reason.trim() || set.isPending}
            onClick={() => void send(n)}
          >
            {set.isPending ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/** How long each kind of data is kept: fixed rules, and the periods a platform admin may change. */
export function RetentionList() {
  const { data, isPending, isError, error } = useRetention();
  const { notice, show, clear } = useDecisionNotice();
  const [editing, setEditing] = useState<RetentionRow | null>(null);

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Compliance</h1>
          <p className="mc-sub">
            How long each kind of data is kept. Fixed rules come from a
            clinical, legal or privacy decision and are shown, never changed
            here. Operational periods can be changed inside their limits.
          </p>
        </div>
      </div>
      <ComplianceTabs />
      <DecisionNotice message={notice} onClose={clear} />

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={6} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the retention settings"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.results.map((r) => (
              <div
                key={r.key}
                className="mc-row"
                style={{ alignItems: "flex-start" }}
              >
                <div className="mc-row-main">
                  <div
                    className="mc-row-title"
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    {r.label}
                    {r.editable ? (
                      <span className="mc-badge mc-badge-info">
                        Can be changed
                      </span>
                    ) : (
                      <span className="mc-badge mc-badge-neutral">
                        Fixed rule
                      </span>
                    )}
                  </div>
                  <div className="mc-row-meta">{r.rule}</div>
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    {[
                      r.value !== null ? `Kept ${period(r, r.value)}` : null,
                      r.source ? SOURCE[r.source] : null,
                      r.editable && r.default !== null && r.source === "console"
                        ? `Server default ${period(r, r.default)}`
                        : null,
                      r.enforced_by ? `Applied by ${r.enforced_by}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                {r.editable && (
                  <button
                    type="button"
                    className="mc-btn-ghost"
                    aria-label={`Change ${r.label}`}
                    onClick={() => setEditing(r)}
                  >
                    Change
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
      {data && (
        <ul className="mc-hint" style={{ marginTop: 14, paddingLeft: 18 }}>
          {data.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}

      {editing && (
        <ChangeModal
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            show(message);
          }}
        />
      )}
    </>
  );
}
