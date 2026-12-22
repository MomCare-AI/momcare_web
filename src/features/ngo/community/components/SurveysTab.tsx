"use client";

import { useState } from "react";
import { MessageSquareText, Plus } from "lucide-react";

import { Card, Dot, Empty, FormCard } from "../../components/blocks";
import { HubAside } from "@/shared/ui/HubAside";
import { Loader } from "@/shared/ui/Loader";
import { AxisBars, RankBars, ShareRows } from "@/shared/ui/charts";
import { resultBars } from "../numbers";
import { useNgoSession } from "../../hooks/useNgoSession";
import { useProgrammes } from "../../outreach/hooks";
import {
  ErrorNote,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "../../components/ui";
import { makeCode, splitList } from "../codes";
import { useSurveyMutations, useSurveyResults, useSurveys } from "../hooks";
import type {
  QuestionType,
  Survey,
  SurveyAudience,
  SurveyInput,
  SurveyQuestion,
  SurveyQuestionResult,
  SurveyStatus,
} from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const STATUS: Record<
  SurveyStatus,
  { label: string; tone: "amber" | "green" | "slate" }
> = {
  draft: { label: "Draft", tone: "amber" },
  open: { label: "Open", tone: "green" },
  closed: { label: "Closed", tone: "slate" },
};
const TYPE_LABEL: Record<QuestionType, string> = {
  rating: "A rating from 1 to 5",
  yes_no: "Yes or no",
  choice: "One of a list",
  text: "A written answer",
};

interface Row {
  code: string;
  text: string;
  type: QuestionType;
  required: boolean;
  choices: string;
}

const blankRow = (): Row => ({
  code: "",
  text: "",
  type: "rating",
  required: false,
  choices: "",
});

function toQuestions(rows: Row[]): SurveyQuestion[] {
  const taken = new Set(rows.map((r) => r.code).filter(Boolean));
  return rows.map((r) => ({
    code: r.code || makeCode(r.text, taken),
    text: r.text.trim(),
    type: r.type,
    required: r.required,
    ...(r.type === "choice" ? { choices: splitList(r.choices) } : {}),
  }));
}

function SurveyForm({
  survey,
  onDone,
}: {
  survey: Survey | null;
  onDone: () => void;
}) {
  const { create, update } = useSurveyMutations();
  const programmes = useProgrammes();
  const [title, setTitle] = useState(survey?.title ?? "");
  const [description, setDescription] = useState(survey?.description ?? "");
  const [audience, setAudience] = useState<SurveyAudience>(
    survey?.audience ?? "all_members"
  );
  const [programme, setProgramme] = useState(survey?.programme?.id ?? "");
  const [rows, setRows] = useState<Row[]>(
    survey
      ? survey.questions.map((q) => ({
          code: q.code,
          text: q.text,
          type: q.type,
          required: q.required,
          choices: q.choices?.join(", ") ?? "",
        }))
      : [blankRow()]
  );
  const set = (i: number, patch: Partial<Row>) =>
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const saving = create.isPending || update.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: SurveyInput = {
      title: title.trim(),
      description: description.trim(),
      audience,
      programme: audience === "programme" ? programme || null : null,
      questions: toQuestions(rows),
    };
    if (survey) update.mutate({ id: survey.id, input }, { onSuccess: onDone });
    else create.mutate(input, { onSuccess: onDone });
  };

  return (
    <FormCard
      icon={MessageSquareText}
      title={survey ? "Edit draft" : "New survey"}
      text="Answers are anonymous. The questions cannot change once the survey is open."
      onSubmit={submit}
    >
      <label className="ngo-field ngo-wide">
        Title
        <input
          maxLength={150}
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={field}
        />
      </label>
      <label className="ngo-field ngo-wide">
        Why you are asking (optional)
        <input
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={field}
        />
      </label>
      <label className="ngo-field">
        Who is asked
        <SelectField
          value={audience}
          onChange={(e) => setAudience(e.target.value as SurveyAudience)}
          className={field}
        >
          <option value="all_members">
            Every woman in your community register
          </option>
          <option value="programme">One program&apos;s beneficiaries</option>
        </SelectField>
      </label>
      {audience === "programme" && (
        <label className="ngo-field">
          Program
          <SelectField
            required
            value={programme}
            onChange={(e) => setProgramme(e.target.value)}
            className={field}
          >
            <option value="">Choose a program</option>
            {programmes.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </SelectField>
        </label>
      )}
      <fieldset className="ngo-wide ngo-group">
        <legend>Questions</legend>
        {rows.map((r, i) => (
          <div key={i} className="ngo-box ngo-question">
            <input
              maxLength={300}
              aria-label={`Question ${i + 1}`}
              placeholder="Question"
              value={r.text}
              onChange={(e) => set(i, { text: e.target.value })}
              className={`${field} ngo-q-text`}
            />
            <SelectField
              aria-label={`Answer type ${i + 1}`}
              value={r.type}
              onChange={(e) => set(i, { type: e.target.value as QuestionType })}
              className={`${field} ngo-q-type`}
            >
              {(Object.keys(TYPE_LABEL) as QuestionType[]).map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </SelectField>
            <label className="ngo-check">
              <input
                type="checkbox"
                checked={r.required}
                onChange={(e) => set(i, { required: e.target.checked })}
              />
              Required
            </label>
            {r.type === "choice" && (
              <input
                maxLength={1000}
                aria-label={`Choices ${i + 1}`}
                placeholder="Two to ten choices, separated by commas"
                value={r.choices}
                onChange={(e) => set(i, { choices: e.target.value })}
                className={`${field} ngo-q-all`}
              />
            )}
            <div className="ngo-q-all">
              <button
                type="button"
                className={btnSmall}
                disabled={rows.length === 1}
                onClick={() => setRows(rows.filter((_, j) => j !== i))}
              >
                Remove question {i + 1}
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className={btnSmall}
          onClick={() => setRows([...rows, blankRow()])}
        >
          <Plus size={15} strokeWidth={1.9} aria-hidden />
          Add a question
        </button>
      </fieldset>
      {!!(create.error ?? update.error) && (
        <div className="ngo-wide">
          <ErrorNote error={create.error ?? update.error} />
        </div>
      )}
      <div className="ngo-actions ngo-wide">
        <button type="submit" className={btnPrimary} disabled={saving}>
          {saving ? "Saving…" : "Save draft"}
        </button>
        <button type="button" className={btnGhost} onClick={onDone}>
          Cancel
        </button>
      </div>
    </FormCard>
  );
}

function Results({ id }: { id: string }) {
  const { data, isLoading, error } = useSurveyResults(id);
  if (isLoading)
    return <Loader kind="report" size="sm" label="Loading results" />;
  if (error) return <ErrorNote error={error} />;
  if (!data) return null;
  return (
    <div className="ngo-results">
      <p className="ngo-lead">
        <b>{data.responses}</b> response{data.responses === 1 ? "" : "s"}
      </p>
      <div className="ngo-resultgrid">
        {data.questions.map((q) => (
          <section key={q.code} className="ngo-box">
            <h4 className="ngo-h3">{q.text}</h4>
            <p className="ngo-hint">Answered by {q.answered}</p>
            {q.counts && <Counts question={q} />}
            {q.type === "rating" && (
              <p className="ngo-text">
                Average:{" "}
                {q.mean === null || q.mean === undefined
                  ? typeof q.answered === "number" && q.answered >= 5
                    ? "hidden so that small groups can't be identified"
                    : "needs 5 or more answers"
                  : q.mean}
              </p>
            )}
            {q.type === "text" &&
              (q.texts ? (
                <ul className="ngo-quotes">
                  {q.texts.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              ) : (
                <p className="ngo-hint">
                  Written answers are shown to your administrator only.
                </p>
              ))}
          </section>
        ))}
      </div>
      <p className="ngo-hint">{data.suppression}</p>
      <p className="ngo-hint">
        Answers are anonymous: nobody can tell who said what.
      </p>
    </div>
  );
}

const SHARE_TONES = ["main", "lime", "green", "ink", "soft"] as const;

/** The answers as a chart, or as sent where the server hid a small count. */
function Counts({ question: q }: { question: SurveyQuestionResult }) {
  const bars = resultBars(q);
  if (!bars)
    return (
      <dl className="ngo-counts">
        {Object.entries(q.counts ?? {}).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    );
  if (q.type === "rating")
    return (
      <AxisBars
        label={`Answers to: ${q.text}`}
        yLabel="Answers"
        xLabel="Rating, 5 is best"
        height={170}
        legend={false}
        series={[{ key: "n", label: "Answers", tone: "main" }]}
        bars={bars.map((b) => ({
          key: b.key,
          label: b.key,
          title: `Rated ${b.key}`,
          parts: [{ key: "n", value: b.value }],
        }))}
      />
    );
  return q.type === "yes_no" ? (
    <ShareRows
      label={`Answers to: ${q.text}`}
      slices={bars.map((b, i) => ({
        key: b.key,
        label: b.key,
        value: b.value,
        tone: SHARE_TONES[i % SHARE_TONES.length],
      }))}
    />
  ) : (
    <RankBars
      items={[...bars]
        .sort((a, b) => b.value - a.value)
        .map((b) => ({ key: b.key, label: b.key, value: b.value }))}
    />
  );
}

export function SurveysTab() {
  const list = useSurveys();
  const { action } = useSurveyMutations();
  const isAdmin = useNgoSession()?.roleCode === "ngo_admin";
  const [form, setForm] = useState<null | { survey: Survey | null }>(null);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <>
      <HubAside>
        {isAdmin && form === null && (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => setForm({ survey: null })}
          >
            <Plus size={17} strokeWidth={1.9} aria-hidden />
            New survey
          </button>
        )}
      </HubAside>
      <p className="ngo-text">
        Short questions put to the women you serve. Nobody can tell who said
        what.
      </p>

      {form && (
        <SurveyForm
          key={form.survey?.id ?? "new"}
          survey={form.survey}
          onDone={() => setForm(null)}
        />
      )}

      <ErrorNote error={list.error ?? action.error} />

      <div className="ngo-programs">
        {list.isLoading && (
          <div className="ngo-waiting">
            <Loader kind="water" label="Loading" />
          </div>
        )}
        {list.data?.length === 0 && (
          <Card>
            <Empty
              icon={MessageSquareText}
              title="No surveys yet."
              text="Ask a few short questions and see the answers as charts."
            />
          </Card>
        )}
        {list.data?.map((s) => (
          <section
            key={s.id}
            className="ngo-card"
            data-open={open === s.id || undefined}
          >
            <div className="ngo-program-head">
              <Dot
                icon={MessageSquareText}
                tone={
                  s.status === "open"
                    ? "main"
                    : s.status === "draft"
                      ? "lime"
                      : undefined
                }
              />
              <div className="ngo-item-main">
                <h3 className="ngo-card-title">{s.title}</h3>
                <p className="ngo-card-note">
                  {s.questions.length} question
                  {s.questions.length === 1 ? "" : "s"} ·{" "}
                  {s.programme
                    ? s.programme.name
                    : "Every woman in your register"}
                  {s.responses !== undefined
                    ? ` · ${s.responses} response${s.responses === 1 ? "" : "s"}`
                    : ""}
                </p>
              </div>
              <Pill tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Pill>
            </div>
            {s.description && <p className="ngo-text">{s.description}</p>}
            <div className="ngo-actions">
              {s.status !== "draft" && (
                <button
                  type="button"
                  className={btnSmall}
                  aria-expanded={open === s.id}
                  onClick={() => setOpen(open === s.id ? null : s.id)}
                >
                  {open === s.id ? "Hide results" : "Results"}
                </button>
              )}
              {isAdmin && s.status === "draft" && (
                <>
                  <button
                    type="button"
                    className={btnSmall}
                    onClick={() => setForm({ survey: s })}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={btnSmall}
                    disabled={action.isPending}
                    onClick={() => action.mutate({ id: s.id, action: "open" })}
                  >
                    Open to answers
                  </button>
                </>
              )}
              {isAdmin && s.status === "open" && (
                <button
                  type="button"
                  className={btnSmallDanger}
                  disabled={action.isPending}
                  onClick={() => action.mutate({ id: s.id, action: "close" })}
                >
                  Close
                </button>
              )}
            </div>
            {open === s.id && <Results id={s.id} />}
          </section>
        ))}
      </div>
    </>
  );
}
