"use client";

import { useState } from "react";
import {
  Clock3,
  Info,
  Lock,
  PencilLine,
  ServerCog,
  SlidersHorizontal,
} from "lucide-react";

import {
  useRetention,
  useSetRetention,
} from "@/features/platform-admin/compliance/hooks";
import type { RetentionRow } from "@/features/platform-admin/compliance/types";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import lines from "@/features/platform-admin/ui/lines.module.css";
import {
  Counters,
  LoadError,
  NoteCard,
  Panel,
  Row,
  RowsWait,
} from "@/features/platform-admin/ui/parts";
import { Modal } from "@/shared/ui/Modal";
import { PageHeader } from "@/shared/ui/PageHeader";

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

function RuleLine({
  r,
  onChange,
}: {
  r: RetentionRow;
  onChange: (r: RetentionRow) => void;
}) {
  return (
    <li>
      <span className="mc-dot" data-tone={r.editable ? "main" : "ink"}>
        {r.editable ? (
          <Clock3 size={19} strokeWidth={1.9} aria-hidden />
        ) : (
          <Lock size={17} strokeWidth={2} aria-hidden />
        )}
      </span>
      <div className={lines.text}>
        <p className={lines.name}>{r.label}</p>
        <p className={lines.about}>{r.rule}</p>
        <p className={lines.about}>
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
        </p>
      </div>
      {r.editable && (
        <span className={lines.end}>
          <button
            type="button"
            className="mc-btn-ghost"
            aria-label={`Change ${r.label}`}
            onClick={() => onChange(r)}
          >
            <PencilLine size={16} strokeWidth={1.9} aria-hidden />
            Change
          </button>
        </span>
      )}
    </li>
  );
}

/** How long each kind of data is kept: fixed rules, and the periods a platform admin may change. */
export function RetentionList() {
  const { data, isPending, isError, error, refetch } = useRetention();
  const { notice, show, clear } = useDecisionNotice();
  const [editing, setEditing] = useState<RetentionRow | null>(null);
  const rows = data?.results ?? [];
  const periods = rows.filter((r) => r.editable);
  const fixed = rows.filter((r) => !r.editable);

  return (
    <>
      <PageHeader title="Data retention" />
      <DecisionNotice message={notice} onClose={clear} />

      {isError ? (
        <Panel>
          <LoadError
            title="Could not load the retention settings"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        </Panel>
      ) : (
        <>
          <Counters
            columns={3}
            items={[
              {
                label: "Periods that can be changed",
                value: data && String(periods.length),
                Icon: SlidersHorizontal,
                tone: "main",
              },
              {
                label: "Changed here from the server's setting",
                value:
                  data &&
                  String(periods.filter((r) => r.source === "console").length),
                Icon: ServerCog,
                tone: "lime",
              },
              {
                label: "Fixed rules",
                value: data && String(fixed.length),
                Icon: Lock,
                tone: "ink",
              },
            ]}
          />
          <Row>
            <Panel
              title="Periods that can be changed"
              count={data ? periods.length : undefined}
              sub="Each inside its limits. A change applies from the next run of the job that enforces it."
              flush
            >
              {isPending ? (
                <RowsWait count={3} />
              ) : (
                <ul
                  className={lines.lines}
                  aria-label="Periods that can be changed"
                >
                  {periods.map((r) => (
                    <RuleLine key={r.key} r={r} onChange={setEditing} />
                  ))}
                </ul>
              )}
            </Panel>
            <NoteCard
              title="How retention works"
              items={
                data && data.notes.length > 0
                  ? data.notes.map((text) => ({ Icon: Info, text }))
                  : [
                      {
                        Icon: Lock,
                        text: "Fixed rules come from a clinical, legal or privacy decision. They are shown, never changed here.",
                      },
                    ]
              }
            />
          </Row>
          <Panel
            title="Fixed rules"
            count={data ? fixed.length : undefined}
            flush
          >
            {isPending ? (
              <RowsWait count={3} />
            ) : (
              <ul
                className={`${lines.lines} ${lines.cols}`}
                aria-label="Fixed rules"
              >
                {fixed.map((r) => (
                  <RuleLine key={r.key} r={r} onChange={setEditing} />
                ))}
              </ul>
            )}
          </Panel>
        </>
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
