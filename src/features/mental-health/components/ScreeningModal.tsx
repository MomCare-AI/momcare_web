"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { isoToZonedInput } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";

import { useInstrument, useInstruments, useRecordScreening } from "../hooks";
import type { InstrumentCode, Screening } from "../types";
import {
  NOT_A_DIAGNOSIS,
  buildScreening,
  screeningProblem,
  type Chosen,
} from "../words";
import { nowInput } from "@/shared/lib/inputDates";
import { SelectField } from "@/shared/ui/SelectField";
import ui from "./mood.module.css";

/**
 * Record a questionnaire asked at a visit. The clinician ticks each answer the woman gave; the server
 * does the scoring (nothing is added up here). A saved screening is never edited.
 */
export function ScreeningModal({
  pregnancyId,
  zone,
  onClose,
  onSaved,
}: {
  pregnancyId: string;
  zone: string | null;
  onClose: () => void;
  onSaved: (s: Screening) => void;
}) {
  const list = useInstruments();
  const record = useRecordScreening(pregnancyId);
  const [code, setCode] = useState<InstrumentCode | "">("");
  const instrument = useInstrument(code);
  const [chosen, setChosen] = useState<Chosen>({});
  const [completedAt, setCompletedAt] = useState(() =>
    isoToZonedInput(new Date().toISOString(), zone)
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);

  const pick = (next: string) => {
    setCode(next as InstrumentCode | "");
    setChosen({});
    setProblem(null);
    setRefused([]);
  };

  const submit = () => {
    setRefused([]);
    const p = screeningProblem(instrument.data, chosen, completedAt, zone);
    setProblem(p);
    if (p || !instrument.data) return;
    record.mutate(buildScreening(instrument.data, chosen, completedAt, zone), {
      onSuccess: (s) => onSaved(s as Screening),
      onError: (e) =>
        setRefused(refusalMessages(e, "Could not save the screening.")),
    });
  };

  const i = instrument.data;

  return (
    <Modal
      open
      onClose={onClose}
      title="Record a screening"
      subtitle="Ask the questions in the clinic and tick the answer she gives. English only. Nothing is scored until it is saved, and a saved screening cannot be edited."
    >
      <div className={ui.dialog}>
        <div className="mc-formgrid">
          <div>
            <label className="mc-label" htmlFor="scr-instrument">
              Questionnaire <span className="mc-req">*</span>
            </label>
            <SelectField
              id="scr-instrument"
              className="mc-input"
              value={code}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">Choose…</option>
              {(list.data?.instruments ?? []).map((o) => (
                <option key={o.code} value={o.code}>
                  {o.short_name}: {o.name}
                </option>
              ))}
            </SelectField>
            {list.isError && (
              <p
                className="mc-alert mc-alert-error"
                role="alert"
                style={{ marginTop: 8 }}
              >
                Could not load the questionnaires.
              </p>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="scr-when">
              When it was asked <span className="mc-req">*</span>
            </label>
            <input
              id="scr-when"
              type="datetime-local"
              className="mc-input"
              value={completedAt}
              max={nowInput()}
              onChange={(e) => setCompletedAt(e.target.value)}
            />
            <p className="mc-hint">Clock: {zone ?? "this device"}</p>
          </div>
        </div>

        {code !== "" && instrument.isPending && (
          <p className="mc-hint">Loading the questions…</p>
        )}
        {instrument.isError && (
          <p
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            Could not load the questions.
          </p>
        )}

        {i && (
          <div style={{ marginTop: 14 }}>
            <p className="mc-hint" style={{ marginTop: 0 }}>
              {i.instructions}
            </p>
            {i.items.map((item) => (
              <fieldset
                key={item.number}
                style={{
                  border: 0,
                  padding: "12px 0 0",
                  margin: "12px 0 0",
                  minWidth: 0,
                  borderTop: "1px solid var(--c-border-soft)",
                }}
                aria-label={`Question ${item.number}`}
              >
                <legend
                  className="mc-label"
                  style={{
                    padding: 0,
                    float: "left",
                    width: "100%",
                    lineHeight: 1.45,
                  }}
                >
                  {item.number}. {item.text}
                  {item.required ? (
                    <span className="mc-req"> *</span>
                  ) : (
                    <span className="mc-unit"> (optional)</span>
                  )}
                </legend>
                <div
                  style={{
                    display: "grid",
                    gap: 6,
                    clear: "both",
                    paddingLeft: 2,
                  }}
                >
                  {item.options.map((o) => (
                    <label key={o.index} className="mc-check">
                      <input
                        type="radio"
                        name={`scr-q-${item.number}`}
                        checked={chosen[item.number] === o.index}
                        onChange={() =>
                          setChosen((c) => ({ ...c, [item.number]: o.index }))
                        }
                      />
                      {o.text}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <p className="mc-hint" style={{ marginTop: 14 }}>
              {i.notice}
            </p>
            <p className="mc-hint">
              {i.language_note} {NOT_A_DIAGNOSIS} Not reviewed by an
              obstetrician or a psychiatrist.
            </p>
          </div>
        )}

        {problem && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {problem}
          </div>
        )}
        {refused.length > 0 && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {refused.map((m) => (
              <div key={m}>{m}</div>
            ))}
          </div>
        )}
        <div className="mc-modal-actions" style={{ marginTop: 20 }}>
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="mc-btn"
            disabled={record.isPending}
            onClick={submit}
          >
            {record.isPending ? "Saving…" : "Save the screening"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
