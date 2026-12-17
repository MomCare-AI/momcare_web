"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useAddNote, useCaseNotes } from "../hooks";
import { MESSAGE_MAX, NOTE_SIDE_LABEL, messageProblem } from "../words";

/**
 * What this hospital and the ambulance service tell each other about one case. Not a chat: no threads, nobody else
 * reads it, and a note is never edited or removed. It opens once an NGO has accepted the case.
 */
export function CaseNotes({
  caseId,
  hasResponder,
  zone,
}: {
  caseId: string;
  hasResponder: boolean;
  zone: string | null;
}) {
  // Notes are oldest first: open on the LAST page, where the NGO's latest
  // reply and the note just sent are (review batch 43). A page the user picks
  // stays picked; sending returns to the latest.
  const [chosen, setChosen] = useState<number | null>(null);
  const [last, setLast] = useState(1);
  const page = chosen ?? last;
  const notes = useCaseNotes(hasResponder ? caseId : null, page);
  const totalPages = notes.data?.total_pages ?? 1;
  if (chosen === null && totalPages > last) setLast(totalPages);
  const add = useAddNote(caseId);
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);

  const send = () => {
    setRefused([]);
    const p = messageProblem(body);
    setProblem(p);
    if (p) return;
    add.mutate(body, {
      onSuccess: () => {
        setBody("");
        setChosen(null);
      },
      onError: (e) =>
        setRefused(refusalMessages(e, "Could not send the note.")),
    });
  };

  return (
    <section aria-label="Notes with the ambulance service">
      <h3 className="mc-label">Notes with the ambulance service</h3>
      {!hasResponder ? (
        <p className="mc-hint">
          Notes open once an NGO has accepted the case. Only this hospital and
          that NGO read them.
        </p>
      ) : (
        <>
          {notes.isPending ? (
            <RowSkeleton count={2} />
          ) : notes.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {notes.error instanceof Error
                ? notes.error.message
                : "Could not load the notes."}
            </p>
          ) : notes.data.results.length === 0 ? (
            <p className="mc-hint">No notes yet.</p>
          ) : (
            <>
              <div className="mc-rows">
                {notes.data.results.map((n) => (
                  <article
                    key={n.id}
                    className="mc-row"
                    aria-label={`Note from ${n.author_name}`}
                  >
                    <div className="mc-main">
                      <div className="mc-meta">
                        {n.author_name} · {NOTE_SIDE_LABEL[n.side]} ·{" "}
                        {formatZoned(n.created_at, zone)}
                      </div>
                      <div style={{ fontSize: 14, whiteSpace: "pre-wrap" }}>
                        {n.body}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <Pager
                page={page}
                totalPages={notes.data.total_pages}
                count={notes.data.count}
                onPage={setChosen}
              />
            </>
          )}
          <label
            className="mc-label"
            htmlFor="case-note"
            style={{ marginTop: 12 }}
          >
            Add a note for the ambulance service
          </label>
          <textarea
            id="case-note"
            className="mc-input"
            rows={2}
            maxLength={MESSAGE_MAX}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            aria-invalid={Boolean(problem)}
          />
          <p className="mc-hint">
            It is kept with the case and cannot be edited or removed.
          </p>
          {problem && (
            <p className="mc-alert mc-alert-error" role="alert">
              {problem}
            </p>
          )}
          {refused.length > 0 && (
            <div className="mc-alert mc-alert-error" role="alert">
              {refused.map((m) => (
                <div key={m}>{m}</div>
              ))}
            </div>
          )}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: 8,
            }}
          >
            <button
              type="button"
              className="mc-btn"
              disabled={add.isPending}
              onClick={send}
            >
              {add.isPending ? "Sending…" : "Send the note"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
