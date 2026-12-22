"use client";

import { useState } from "react";
import { Check, Cpu, SlidersHorizontal, Type } from "lucide-react";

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
import lines from "@/features/platform-admin/ui/lines.module.css";
import { LoadError, Panel, RowsWait } from "@/features/platform-admin/ui/parts";
import { Loader } from "@/shared/ui/Loader";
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
            <Loader size="sm" label="Loading the live list" />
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
              style={{
                display: "grid",
                gap: 4,
                maxHeight: 280,
                overflowY: "auto",
                marginTop: 10,
                padding: 6,
                borderRadius: 20,
                background: "var(--c-ground)",
              }}
            >
              {matches.slice(0, SHOWN).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={picked === m.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    width: "100%",
                    padding: "11px 14px",
                    border: "none",
                    borderRadius: 14,
                    background:
                      picked === m.id ? "var(--c-soft-card)" : "transparent",
                    font: "inherit",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                  onClick={() => setPicked(m.id)}
                >
                  <div className="mc-row-main">
                    <div className="mc-row-title">{m.id}</div>
                    <div className="mc-row-meta">
                      {priceLine(m) || "No details listed"}
                    </div>
                  </div>
                  {picked === m.id && (
                    <Check size={18} strokeWidth={2.2} aria-hidden />
                  )}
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
      <Panel
        title="Model and word limit"
        tools={
          config.data && (
            <button
              type="button"
              className="mc-btn-ghost"
              onClick={() => setOpen(true)}
            >
              <SlidersHorizontal size={16} strokeWidth={2} aria-hidden />
              Change
            </button>
          )
        }
      >
        {config.isPending ? (
          <div role="status">
            <span className="mc-sr-only">Loading…</span>
            <RowsWait count={2} />
          </div>
        ) : config.isError ? (
          <LoadError
            title="The AI settings could not be loaded"
            message={config.error?.message}
            onRetry={() => void config.refetch()}
          />
        ) : (
          <div className={lines.tiles}>
            <div className={lines.tile}>
              <span className="mc-dot" data-tone="main">
                <Cpu size={20} strokeWidth={1.9} aria-hidden />
              </span>
              <span className={lines.label}>Model</span>
              <span className={lines.value}>{config.data.current_model}</span>
            </div>
            <div className={lines.tile}>
              <span className="mc-dot" data-tone="lime">
                <Type size={20} strokeWidth={1.9} aria-hidden />
              </span>
              <span className={lines.label}>Word limit</span>
              <span className={lines.value}>{config.data.max_words} words</span>
            </div>
          </div>
        )}
        <p className="mc-hint" style={{ margin: "14px 0 0" }}>
          The model writes every AI Summary. The limit is how long one may be.
        </p>
      </Panel>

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
