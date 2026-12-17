"use client";

import { useState } from "react";
import { Cpu } from "lucide-react";

import {
  useAIProviderConfig,
  useAvailableModels,
  useUpdateAIProviderConfig,
} from "@/features/platform-ai/hooks/usePlatformAI";
import type { AvailableModel } from "@/features/platform-ai/types";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { Modal } from "@/shared/ui/Modal";

const SHOWN = 40;

/** Dollars per million tokens, from OpenRouter's per-token text. Unknown or negative (a router with no fixed price) shows nothing. */
export function perMillion(perToken: string | null | undefined): string | null {
  if (perToken === null || perToken === undefined || perToken === "")
    return null;
  const n = Number(perToken) * 1_000_000;
  if (!Number.isFinite(n) || n < 0) return null;
  if (n === 0) return "free";
  return `$${n >= 0.01 ? n.toFixed(2) : n.toPrecision(2)}`;
}

export function priceLine(m: AvailableModel): string {
  const input = perMillion(m.pricing?.prompt);
  const output = perMillion(m.pricing?.completion);
  const context = m.context_length
    ? `${m.context_length.toLocaleString("en-US")} tokens of context`
    : null;
  const price =
    input || output
      ? `${[input && `${input} in`, output && `${output} out`].filter(Boolean).join(" · ")} per million tokens`
      : null;
  return [context, price].filter(Boolean).join(" · ");
}

function ChangeModal({
  model,
  maxWords,
  onClose,
  onSaved,
}: {
  model: string;
  maxWords: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const models = useAvailableModels(true);
  const update = useUpdateAIProviderConfig();
  const [picked, setPicked] = useState(model);
  const [search, setSearch] = useState("");
  const [words, setWords] = useState(String(maxWords));
  const [error, setError] = useState<string | null>(null);

  const wordsNumber = Number(words);
  const wordsBad = !/^\d+$/.test(words.trim()) || wordsNumber < 1;
  const changes: { current_model?: string; max_words?: number } = {};
  if (picked !== model) changes.current_model = picked;
  if (!wordsBad && wordsNumber !== maxWords) changes.max_words = wordsNumber;
  const nothing = Object.keys(changes).length === 0;

  const needle = search.trim().toLowerCase();
  const matches = (models.data ?? []).filter(
    (m) => !needle || m.id.toLowerCase().includes(needle)
  );

  const save = async () => {
    setError(null);
    try {
      await update.mutateAsync(changes);
      const said = [
        changes.current_model
          ? `The model is now ${changes.current_model}.`
          : null,
        changes.max_words
          ? `The word limit is now ${changes.max_words}.`
          : null,
      ]
        .filter(Boolean)
        .join(" ");
      onSaved(said);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not save the AI settings."
      );
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Change the AI model"
      subtitle="Every patient summary and care-plan helper that uses the platform model switches to it from the next call. The change is written in the activity log."
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="mc-label" htmlFor="ai-model-search">
            Model
          </label>
          <input
            maxLength={100}
            id="ai-model-search"
            type="search"
            className="mc-input"
            placeholder="Search the models OpenRouter serves"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="mc-hint">
            Chosen: <strong>{picked}</strong>
          </span>
          {models.isPending ? (
            <p className="mc-hint">Loading the live list…</p>
          ) : models.isError ? (
            <div className="mc-alert mc-alert-error" role="alert">
              The model list could not be loaded. {models.error?.message}
            </div>
          ) : (models.data ?? []).length === 0 ? (
            <p className="mc-hint" role="status">
              OpenRouter could not be reached, so there is no list to choose
              from right now. Try again in a moment. The word limit can still be
              changed.
            </p>
          ) : matches.length === 0 ? (
            <p className="mc-hint">No model matches &ldquo;{search}&rdquo;.</p>
          ) : (
            <div
              className="mc-rows"
              style={{
                maxHeight: 260,
                overflowY: "auto",
                marginTop: 8,
                border: "1px solid var(--c-border)",
                borderRadius: "var(--r-control)",
                background: "var(--c-card)",
              }}
            >
              {matches.slice(0, SHOWN).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="mc-row"
                  aria-pressed={picked === m.id}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    cursor: "pointer",
                    font: "inherit",
                    border: "none",
                    borderBottom: "1px solid var(--c-border-soft)",
                    padding: "10px 14px",
                    background:
                      picked === m.id ? "var(--c-teal-wash)" : "transparent",
                    boxShadow:
                      picked === m.id
                        ? "inset 3px 0 0 var(--c-teal)"
                        : undefined,
                    transition: "background-color var(--dur-fast) ease",
                  }}
                  onClick={() => setPicked(m.id)}
                >
                  <div className="mc-row-main">
                    <div className="mc-row-title">{m.id}</div>
                    <div className="mc-row-meta">
                      {priceLine(m) || "No details listed"}
                    </div>
                  </div>
                </button>
              ))}
              {matches.length > SHOWN && (
                <p
                  className="mc-hint"
                  style={{ padding: "8px 14px", margin: 0 }}
                >
                  Showing the first {SHOWN} of {matches.length}. Search to
                  narrow it.
                </p>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="mc-label" htmlFor="ai-max-words">
            Word limit for a summary
          </label>
          <input
            maxLength={5}
            id="ai-max-words"
            className="mc-input"
            style={{ maxWidth: 140 }}
            inputMode="numeric"
            value={words}
            onChange={(e) => setWords(e.target.value)}
          />
          <span className="mc-hint">
            A hard limit on every saved summary and on every template an admin
            writes.
          </span>
          {wordsBad && (
            <span className="mc-field-error">
              Enter a whole number of at least 1.
            </span>
          )}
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
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={nothing || wordsBad || update.isPending}
          onClick={() => void save()}
        >
          {update.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </Modal>
  );
}

/** Which model writes the AI Summary, and its word limit. The wording itself lives in the templates below. */
export function ModelSettings() {
  const config = useAIProviderConfig();
  const { notice, show, clear } = useDecisionNotice();
  const [open, setOpen] = useState(false);

  return (
    <>
      <DecisionNotice message={notice} onClose={clear} />
      <Card style={{ marginBottom: 20 }}>
        <CardHeader>
          <div>
            <div className="mc-card-title">
              <Cpu
                size={15}
                strokeWidth={1.9}
                style={{ verticalAlign: -2, marginRight: 6 }}
                aria-hidden
              />
              Model and word limit
            </div>
            <div className="mc-card-sub">
              The model that writes every AI Summary, and the hard limit on how
              long one may be.
            </div>
          </div>
          {config.data && (
            <button
              type="button"
              className="mc-btn-ghost"
              onClick={() => setOpen(true)}
            >
              Change
            </button>
          )}
        </CardHeader>
        <CardBody>
          {config.isPending ? (
            <div role="status">
              <span className="mc-sr-only">Loading…</span>
              <div className="mc-pairs" aria-hidden="true">
                {[0, 1].map((i) => (
                  <div key={i}>
                    <Skeleton
                      className="h-3"
                      style={{ width: 72, marginBottom: 8 }}
                    />
                    <Skeleton className="h-4" style={{ width: 180 }} />
                  </div>
                ))}
              </div>
            </div>
          ) : config.isError ? (
            <p className="mc-hint" role="alert">
              The AI settings could not be loaded. Refresh to try again.
            </p>
          ) : (
            <div className="mc-pairs">
              <div>
                <div className="mc-pair-label">Model</div>
                <div className="mc-pair-value">{config.data.current_model}</div>
              </div>
              <div>
                <div className="mc-pair-label">Word limit</div>
                <div className="mc-pair-value">
                  {config.data.max_words} words
                </div>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {open && config.data && (
        <ChangeModal
          model={config.data.current_model}
          maxWords={config.data.max_words}
          onClose={() => setOpen(false)}
          onSaved={(message) => {
            setOpen(false);
            show(message);
          }}
        />
      )}
    </>
  );
}
