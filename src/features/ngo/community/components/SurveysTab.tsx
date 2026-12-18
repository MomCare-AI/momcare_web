"use client";

import { useState } from "react";

import { useNgoSession } from "../../hooks/useNgoSession";
import { useProgrammes } from "../../outreach/hooks";
import {
  ErrorNote,
  Panel,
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
    <div className="mt-6">
      <Panel title={survey ? "Edit draft" : "New survey"}>
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm font-medium text-slate-700">
            Title
            <input
              maxLength={150}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`${field} mt-1`}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Why you are asking (optional)
            <input
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${field} mt-1`}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Who is asked
              <SelectField
                value={audience}
                onChange={(e) => setAudience(e.target.value as SurveyAudience)}
                className={`${field} mt-1`}
              >
                <option value="all_members">
                  Every woman in your community register
                </option>
                <option value="programme">
                  One program&apos;s beneficiaries
                </option>
              </SelectField>
            </label>
            {audience === "programme" && (
              <label className="text-sm font-medium text-slate-700">
                Program
                <SelectField
                  required
                  value={programme}
                  onChange={(e) => setProgramme(e.target.value)}
                  className={`${field} mt-1`}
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
          </div>
          <fieldset>
            <legend className="text-sm font-medium text-slate-700">
              Questions
            </legend>
            {rows.map((r, i) => (
              <div
                key={i}
                className="mt-2 grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-6"
              >
                <input
                  maxLength={300}
                  aria-label={`Question ${i + 1}`}
                  placeholder="Question"
                  value={r.text}
                  onChange={(e) => set(i, { text: e.target.value })}
                  className={`${field} sm:col-span-3`}
                />
                <SelectField
                  aria-label={`Answer type ${i + 1}`}
                  value={r.type}
                  onChange={(e) =>
                    set(i, { type: e.target.value as QuestionType })
                  }
                  className={`${field} sm:col-span-2`}
                >
                  {(Object.keys(TYPE_LABEL) as QuestionType[]).map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABEL[t]}
                    </option>
                  ))}
                </SelectField>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-teal-600"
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
                    className={`${field} sm:col-span-6`}
                  />
                )}
                <div className="sm:col-span-6">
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
              className={`${btnSmall} mt-2`}
              onClick={() => setRows([...rows, blankRow()])}
            >
              Add a question
            </button>
          </fieldset>
          <ErrorNote error={create.error ?? update.error} />
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary} disabled={saving}>
              {saving ? "Saving…" : "Save draft"}
            </button>
            <button type="button" className={btnGhost} onClick={onDone}>
              Cancel
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}

function Results({ id }: { id: string }) {
  const { data, isLoading, error } = useSurveyResults(id);
  if (isLoading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (error) return <ErrorNote error={error} />;
  if (!data) return null;
  return (
    <div className="space-y-4 text-sm">
      <p className="font-medium text-slate-900">
        {data.responses} response{data.responses === 1 ? "" : "s"}
      </p>
      {data.questions.map((q) => (
        <div key={q.code} className="rounded-xl bg-white p-3">
          <p className="font-medium text-slate-900">{q.text}</p>
          <p className="text-xs text-slate-500">Answered by {q.answered}</p>
          {q.counts && (
            <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {Object.entries(q.counts).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-slate-600">{k}</dt>
                  <dd className="font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {q.type === "rating" && (
            <p className="mt-1 text-slate-700">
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
              <ul className="mt-2 list-inside list-disc text-slate-700">
                {q.texts.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-slate-500">
                Written answers are shown to your administrator only.
              </p>
            ))}
        </div>
      ))}
      <p className="text-xs text-slate-500">{data.suppression}</p>
      <p className="text-xs text-slate-500">
        Answers are anonymous: nobody can tell who said what.
      </p>
    </div>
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
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-500">
          Short questions put to the women you serve. Answers are anonymous and
          questions cannot change once a survey is open.
        </p>
        {isAdmin && form === null && (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => setForm({ survey: null })}
          >
            New survey
          </button>
        )}
      </div>

      {form && (
        <SurveyForm
          key={form.survey?.id ?? "new"}
          survey={form.survey}
          onDone={() => setForm(null)}
        />
      )}

      <ErrorNote error={list.error ?? action.error} />

      <div className="mt-4 space-y-3">
        {list.isLoading && <p className="text-sm text-slate-500">Loading…</p>}
        {list.data?.length === 0 && (
          <p className="text-sm text-slate-500">No surveys yet.</p>
        )}
        {list.data?.map((s) => (
          <section
            key={s.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">{s.title}</h3>
                <p className="text-xs text-slate-500">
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
            {s.description && (
              <p className="mt-2 text-sm text-slate-600">{s.description}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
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
            {open === s.id && (
              <div className="mt-3 rounded-xl bg-slate-50 p-3">
                <Results id={s.id} />
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
