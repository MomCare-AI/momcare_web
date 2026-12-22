"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { Check, CheckCheck, Plus, Undo2 } from "lucide-react";

import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";

import {
  useInstructions,
  useWithdrawInstruction,
  useWriteInstruction,
} from "../hooks";
import type { Instruction, InstructionCategory } from "../types";
import { CATEGORIES, TEXT_MAX, TEXT_MIN } from "../words";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./instructions.module.css";

function WriteModal({
  pregnancyId,
  onClose,
}: {
  pregnancyId: string;
  onClose: () => void;
}) {
  const write = useWriteInstruction(pregnancyId);
  const [category, setCategory] = useState<InstructionCategory>("care_advice");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const long = text.trim().length;
  return (
    <Modal
      open
      onClose={onClose}
      title="Write an instruction"
      subtitle="She reads it in her app. She cannot reply here, so if she needs to be seen, book her a visit or call her."
    >
      <label className="mc-label" htmlFor="ins-category">
        Kind
      </label>
      <SelectField
        id="ins-category"
        className="mc-input"
        value={category}
        onChange={(e) => setCategory(e.target.value as InstructionCategory)}
      >
        {CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </SelectField>
      <div style={{ marginTop: 12 }}>
        <label className="mc-label" htmlFor="ins-text">
          What she should know <span className="mc-req">*</span>
        </label>
        <textarea
          id="ins-text"
          className="mc-input"
          rows={5}
          maxLength={TEXT_MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <p className="mc-hint">
          {long} of {TEXT_MAX} characters
        </p>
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
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={long < TEXT_MIN || write.isPending}
          onClick={() =>
            write.mutate(
              { category, text },
              {
                onSuccess: onClose,
                onError: (e) =>
                  setError(
                    e instanceof Error ? e.message : "Could not send it."
                  ),
              }
            )
          }
        >
          {write.isPending ? "Sending…" : "Send to her"}
        </button>
      </div>
    </Modal>
  );
}

function WithdrawModal({
  pregnancyId,
  item,
  onClose,
}: {
  pregnancyId: string;
  item: Instruction;
  onClose: () => void;
}) {
  const withdraw = useWithdrawInstruction(pregnancyId);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal
      open
      onClose={onClose}
      title="Withdraw this instruction"
      subtitle="It disappears from her app. The record keeps what was written, who wrote it and when it was withdrawn."
    >
      <p style={{ margin: "0 0 12px", fontSize: 14, lineHeight: 1.5 }}>
        “{item.text}”
      </p>
      <label className="mc-label" htmlFor="ins-reason">
        Reason (optional)
      </label>
      <textarea
        id="ins-reason"
        className="mc-input"
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Keep it
        </button>
        <button
          type="button"
          className="mc-btn-danger"
          disabled={withdraw.isPending}
          onClick={() =>
            withdraw.mutate(
              { id: item.id, reason },
              {
                onSuccess: onClose,
                onError: (e) =>
                  setError(
                    e instanceof Error ? e.message : "Could not withdraw it."
                  ),
              }
            )
          }
        >
          {withdraw.isPending ? "Withdrawing…" : "Withdraw"}
        </button>
      </div>
    </Modal>
  );
}

/** What the care team has written to her: whether she has opened it, and a way to withdraw one. */
export function InstructionsPanel({
  pregnancyId,
  canWrite,
}: {
  pregnancyId: string;
  canWrite: boolean;
}) {
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState(false);
  const [withdrawing, setWithdrawing] = useState<Instruction | null>(null);
  const { data, isPending, isError, error } = useInstructions(
    pregnancyId,
    page
  );

  const list = data?.results ?? [];
  const opened = list.filter((i) => i.is_active && i.read_at).length;
  const waiting = list.filter((i) => i.is_active && !i.read_at).length;

  return (
    <>
      <section className={s.panel} aria-label="Instructions">
        <header className={s.head}>
          <div>
            <h2>Instructions</h2>
            <p>
              One-way notes to her. She reads them in her app and cannot reply.
            </p>
          </div>
          {canWrite && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setWriting(true)}
            >
              <Plus size={16} strokeWidth={2} aria-hidden />
              Write an instruction
            </button>
          )}
        </header>

        {data && data.count > 0 && (
          <dl className={s.figures}>
            <div>
              <dt>Written</dt>
              <dd className="mc-kpi-number">{data.count}</dd>
            </div>
            {data.total_pages <= 1 && (
              <>
                <div>
                  <dt>She opened</dt>
                  <dd className="mc-kpi-number">{opened}</dd>
                </div>
                <div>
                  <dt>Still unopened</dt>
                  <dd className="mc-kpi-number">{waiting}</dd>
                </div>
              </>
            )}
          </dl>
        )}

        {isPending ? (
          <Loader kind="chat" label="Opening the instructions" />
        ) : isError ? (
          <EmptyState
            title="Could not load the instructions"
            text={
              error instanceof Error ? error.message : "Try again in a moment."
            }
          />
        ) : list.length === 0 ? (
          <EmptyState
            title="No instructions yet"
            text="Nothing has been written to her for this pregnancy."
          />
        ) : (
          <ol className={s.list}>
            {list.map((i) => {
              const state = !i.is_active ? "off" : i.read_at ? "read" : "sent";
              return (
                <li key={i.id} className={s.item} data-state={state}>
                  <div className={s.bubble}>
                    <div className={s.top}>
                      <span className={s.kind}>{i.category_display}</span>
                      <span className={s.word}>
                        {state === "off"
                          ? "Withdrawn"
                          : state === "read"
                            ? "Read"
                            : "Sent"}
                      </span>
                    </div>
                    <p className={s.text}>{i.text}</p>
                    <div className={s.meta}>
                      <span>
                        {i.created_by_name ? `By ${i.created_by_name}, ` : ""}
                        {formatDateTime(i.created_at)}
                      </span>
                      <span className={s.state}>
                        {state === "read" ? (
                          <CheckCheck size={16} strokeWidth={2.2} aria-hidden />
                        ) : state === "sent" ? (
                          <Check size={16} strokeWidth={2.2} aria-hidden />
                        ) : (
                          <Undo2 size={15} strokeWidth={2} aria-hidden />
                        )}
                        {state === "off"
                          ? `Withdrawn ${formatDateTime(i.deactivated_at)}`
                          : state === "read"
                            ? `She opened it ${formatDateTime(i.read_at)}`
                            : "Not opened yet"}
                      </span>
                    </div>
                  </div>
                  {canWrite && i.is_active && (
                    <button
                      type="button"
                      className={`mc-btn-ghost mc-btn-sm ${s.withdraw}`}
                      onClick={() => setWithdrawing(i)}
                    >
                      Withdraw
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {data && (
          <Pager
            page={page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={setPage}
          />
        )}
      </section>

      {writing && (
        <WriteModal
          pregnancyId={pregnancyId}
          onClose={() => setWriting(false)}
        />
      )}
      {withdrawing && (
        <WithdrawModal
          pregnancyId={pregnancyId}
          item={withdrawing}
          onClose={() => setWithdrawing(null)}
        />
      )}
    </>
  );
}
