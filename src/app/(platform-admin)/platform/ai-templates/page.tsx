"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  FileText,
  PencilLine,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Pager } from "@/features/platform-admin/components/Pager";
import {
  fmtDate,
  fmtDateTime,
} from "@/features/platform-admin/components/format";
import history from "@/features/platform-admin/components/history.module.css";
import {
  LoadError,
  Nothing,
  Panel,
  Row,
  RowsWait,
  Stack,
} from "@/features/platform-admin/ui/parts";
import { ModelSettings } from "@/features/platform-ai/components/ModelSettings";
import {
  useActivateSummaryTemplate,
  useAIProviderConfig,
  useCreateSummaryTemplate,
  useReviewSummaryTemplate,
  useSummaryTemplates,
} from "@/features/platform-ai/hooks/usePlatformAI";
import type {
  AISummaryTemplate,
  TemplateReviewResult,
} from "@/features/platform-ai/types";
import { AxisBars } from "@/shared/ui/charts";
import { Modal } from "@/shared/ui/Modal";
import { PageHeader } from "@/shared/ui/PageHeader";

import s from "./templates.module.css";

export default function PlatformAISummaryTemplatesPage() {
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const templatesQuery = useSummaryTemplates(page);
  const activate = useActivateSummaryTemplate();

  const templates = templatesQuery.data?.results ?? [];
  const active = templates.find((t) => t.is_active);

  return (
    <>
      <PageHeader title="AI summary templates" />

      <Row split="side">
        <Stack>
          <section
            className={`mc-tone-leaf ${s.active}`}
            aria-label="Active template"
          >
            <header>
              <span className="mc-dot" data-tone="ink">
                <Sparkles size={22} strokeWidth={1.9} aria-hidden />
              </span>
              <div>
                <h2>
                  {active ? "Active template" : "No active template here"}
                </h2>
                {active && (
                  <p>
                    {active.word_count} words · written by{" "}
                    {active.created_by_name || "—"} ·{" "}
                    {fmtDateTime(active.activated_at)}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="mc-btn-dark"
                onClick={() => setShowCreate(true)}
              >
                <PencilLine size={17} strokeWidth={1.9} aria-hidden />
                Write new template
              </button>
            </header>
            {active ? (
              <p className={s.words}>{active.content}</p>
            ) : (
              <p className={s.words}>
                {templatesQuery.isPending
                  ? "Loading the guidance the AI follows."
                  : templatesQuery.isError
                    ? "The templates could not be loaded, so the active one cannot be shown."
                    : page > 1
                      ? "The active template is on another page of the history."
                      : "Write one. It becomes active the moment it is saved."}
              </p>
            )}
            <p className={s.rule}>
              <ShieldCheck size={18} strokeWidth={1.9} aria-hidden />
              This guidance shapes every patient&rsquo;s AI Summary, everywhere.
              One template is active at a time, and a new one replaces it at
              once.
            </p>
          </section>

          <Panel title="History" count={templatesQuery.data?.count}>
            {activate.isError && (
              <p role="alert" className="mc-alert mc-alert-error">
                {activate.error instanceof Error
                  ? activate.error.message
                  : "Could not activate this template."}
              </p>
            )}
            {templatesQuery.isPending ? (
              <RowsWait count={3} />
            ) : templatesQuery.isError ? (
              <LoadError
                title="Could not load the templates"
                message="This is a problem reaching the server, not an empty list."
                onRetry={() => void templatesQuery.refetch()}
              />
            ) : templates.length === 0 ? (
              <Nothing
                Icon={FileText}
                title="No templates yet"
                text="Write the first one. It becomes active the moment it is saved."
              />
            ) : (
              <ol className={`${history.line} ${s.history}`}>
                {templates.map((t) => (
                  <TemplateRow
                    key={t.id}
                    template={t}
                    onActivate={() => activate.mutate(t.id)}
                    activating={
                      activate.isPending && activate.variables === t.id
                    }
                  />
                ))}
              </ol>
            )}
            {templatesQuery.data && (
              <Pager
                page={templatesQuery.data.page}
                totalPages={templatesQuery.data.total_pages}
                count={templatesQuery.data.count}
                onPage={setPage}
              />
            )}
          </Panel>
        </Stack>

        <Stack>
          <ModelSettings />
          {templates.length > 0 && (
            <Panel title="Length of each template">
              <AxisBars
                label="Words in each template"
                yLabel="Words"
                xLabel="When it was written"
                height={170}
                series={[
                  { key: "active", label: "Active", tone: "lime" },
                  { key: "old", label: "Earlier", tone: "main" },
                ]}
                bars={[...templates]
                  .reverse()
                  .slice(-6)
                  .map((t) => ({
                    key: t.id,
                    label: fmtDate(t.created_at).replace(/ \d{4}$/, ""),
                    title: `${t.name || "Template"}, ${fmtDate(t.created_at)}`,
                    parts: [
                      { key: "active", value: t.is_active ? t.word_count : 0 },
                      { key: "old", value: t.is_active ? 0 : t.word_count },
                    ],
                  }))}
              />
            </Panel>
          )}
        </Stack>
      </Row>

      <CreateTemplateModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
      />
    </>
  );
}

function TemplateRow({
  template,
  onActivate,
  activating,
}: {
  template: AISummaryTemplate;
  onActivate: () => void;
  activating: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const long = template.content.length > 160;

  return (
    <li>
      <span className="mc-dot" data-tone={template.is_active ? "lime" : "soft"}>
        <FileText size={17} strokeWidth={2} aria-hidden />
      </span>
      <div className={history.text}>
        <p className={history.title}>
          <b style={{ fontWeight: 500 }}>
            {template.name || fmtDateTime(template.created_at)}
          </b>
          {template.is_active && (
            <span className="mc-badge mc-badge-stable">Active</span>
          )}
        </p>
        <p className={history.meta}>
          {template.word_count} words · {fmtDateTime(template.created_at)}
        </p>
        <p className={history.note}>
          {expanded || !long
            ? template.content
            : `${template.content.slice(0, 160)}…`}
          {long && (
            <button
              type="button"
              className="mc-link"
              style={{ marginLeft: 6, display: "inline" }}
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? "Show less" : "Show more"}
            </button>
          )}
        </p>
      </div>
      {!template.is_active && (
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          disabled={activating}
          onClick={onActivate}
        >
          <Check size={15} strokeWidth={2} aria-hidden />
          {activating ? "Activating…" : "Activate"}
        </button>
      )}
    </li>
  );
}

function CreateTemplateModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const configQuery = useAIProviderConfig();
  const review = useReviewSummaryTemplate();
  const create = useCreateSummaryTemplate();

  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [reviewResult, setReviewResult] = useState<TemplateReviewResult | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName("");
      setContent("");
      setReviewResult(null);
      setError(null);
    }
  }

  const wordLimit = configQuery.data?.max_words ?? 130;
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const overLimit = wordCount > wordLimit;

  const runReview = async () => {
    setError(null);
    setReviewResult(null);
    try {
      const result = await review.mutateAsync(content);
      setReviewResult(result);
      if (result.complete && result.enhanced_content) {
        setContent(result.enhanced_content);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not review this template."
      );
    }
  };

  const save = async () => {
    setError(null);
    try {
      await create.mutateAsync({ name: name.trim(), content: content.trim() });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save this template."
      );
    }
  };

  const canSave = reviewResult?.complete === true && !overLimit;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Write new template"
      subtitle="Plain-language guidance for the AI Summary. Review it before saving."
      icon={<Sparkles size={17} strokeWidth={2} aria-hidden />}
    >
      <div style={{ marginBottom: 16 }}>
        <label className="mc-label" htmlFor="template-name">
          Name <span className="mc-req">*</span>
        </label>
        <input
          maxLength={200}
          id="template-name"
          className="mc-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Standard patient summary"
        />
      </div>

      <div style={{ marginBottom: 6 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <label
            className="mc-label"
            htmlFor="template-content"
            style={{ margin: 0 }}
          >
            Guidance <span className="mc-req">*</span>
          </label>
          <span
            className="mc-hint"
            style={{ color: overLimit ? "var(--c-high-text)" : undefined }}
          >
            {wordCount} / {wordLimit} words
          </span>
        </div>
        <textarea
          id="template-content"
          className="mc-input"
          rows={8}
          style={{ resize: "vertical" }}
          value={content}
          maxLength={20000}
          onChange={(e) => {
            setContent(e.target.value);
            setReviewResult(null);
          }}
          placeholder="Say what the summary should tell and in what order. For example: start with her name and gestational age, then the current risk level."
        />
      </div>

      <button
        type="button"
        className="mc-btn-ghost mc-btn-sm"
        disabled={!content.trim() || overLimit || review.isPending}
        onClick={runReview}
      >
        {review.isPending ? "Reviewing…" : "Review"}
      </button>

      {reviewResult && !reviewResult.complete && (
        <p className="mc-alert mc-alert-error" style={{ marginTop: 14 }}>
          <AlertCircle size={15} strokeWidth={2} aria-hidden />
          {reviewResult.message ??
            "This draft is missing some required details."}
        </p>
      )}

      {reviewResult?.complete && (
        <div
          style={{
            marginTop: 14,
            padding: "16px 18px",
            borderRadius: 20,
            background: "var(--c-ground)",
          }}
        >
          <div className="mc-card-sub" style={{ marginBottom: 8 }}>
            AI sample preview (made-up patient, never real data)
          </div>
          <p style={{ whiteSpace: "pre-wrap", margin: 0, fontSize: 14.5 }}>
            {reviewResult.preview_text ??
              "The wording was polished, but a live preview could not be made right now. You can still save."}
          </p>
        </div>
      )}

      {error && (
        <p className="mc-alert mc-alert-error" style={{ marginTop: 16 }}>
          <AlertCircle size={15} strokeWidth={2} aria-hidden />
          {error}
        </p>
      )}

      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
        <button
          type="button"
          className="mc-btn-ghost"
          onClick={onClose}
          disabled={create.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={!name.trim() || !canSave || create.isPending}
          onClick={save}
          title={
            !canSave
              ? "Review the draft and resolve any missing details first"
              : undefined
          }
        >
          {create.isPending ? "Saving…" : "Save and activate"}
        </button>
      </div>
    </Modal>
  );
}
