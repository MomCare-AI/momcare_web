"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import {
  useInstructions,
  useWithdrawInstruction,
  useWriteInstruction,
} from "../hooks";
import type { Instruction, InstructionCategory } from "../types";
import { CATEGORIES, TEXT_MAX, TEXT_MIN } from "../words";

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
      <select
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
      </select>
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
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 16,
        }}
      >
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
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 16,
        }}
      >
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

  return (
    <>
      <Card>
        <CardBody>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <p className="mc-hint" style={{ margin: 0 }}>
              One-way notes to her. She reads them in her app and cannot reply.
            </p>
            {canWrite && (
              <button
                type="button"
                className="mc-btn"
                onClick={() => setWriting(true)}
              >
                Write an instruction
              </button>
            )}
          </div>
        </CardBody>
      </Card>

      <div style={{ marginTop: 12 }}>
        <Card>
          <CardBody>
            {isPending ? (
              <RowSkeleton count={3} variant="plain" />
            ) : isError ? (
              <EmptyState
                title="Could not load the instructions"
                text={
                  error instanceof Error
                    ? error.message
                    : "Try again in a moment."
                }
              />
            ) : data.results.length === 0 ? (
              <EmptyState
                title="No instructions yet"
                text="Nothing has been written to her for this pregnancy."
              />
            ) : (
              <div className="mc-rows">
                {data.results.map((i) => (
                  <div
                    key={i.id}
                    className="mc-row"
                    style={{ alignItems: "flex-start" }}
                  >
                    <div className="mc-row-main">
                      <div
                        className="mc-row-title"
                        style={{ whiteSpace: "pre-wrap" }}
                      >
                        {i.text}
                      </div>
                      <div className="mc-row-meta">
                        {[
                          i.category_display,
                          i.created_by_name ? `by ${i.created_by_name}` : null,
                          formatDateTime(i.created_at),
                          !i.is_active
                            ? `Withdrawn ${formatDateTime(i.deactivated_at)}`
                            : i.read_at
                              ? `She opened it ${formatDateTime(i.read_at)}`
                              : "Not opened yet",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <span
                      className={`mc-badge ${i.is_active ? (i.read_at ? "mc-badge-stable" : "mc-badge-info") : "mc-badge-neutral"}`}
                    >
                      {!i.is_active ? "Withdrawn" : i.read_at ? "Read" : "Sent"}
                    </span>
                    {canWrite && i.is_active && (
                      <button
                        type="button"
                        className="mc-btn-ghost mc-btn-sm"
                        onClick={() => setWithdrawing(i)}
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {data && (
              <Pager
                page={page}
                totalPages={data.total_pages}
                count={data.count}
                onPage={setPage}
              />
            )}
          </CardBody>
        </Card>
      </div>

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
