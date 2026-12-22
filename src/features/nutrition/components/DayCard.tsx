"use client";

import { useState } from "react";

import { Motion } from "@/shared/faces/Motion";

import type { DayScore, MealSlot, NutritionEntry } from "../types";
import {
  SLOT_LABEL,
  SLOT_ORDER,
  SOURCE_LABEL,
  STATUS_TEXT,
  STATUS_TONE,
  componentText,
  dayTitle,
  nutrientText,
  servingText,
} from "../words";
import s from "./nutrition.module.css";

function Meals({ entries }: { entries: NutritionEntry[] }) {
  const bySlot = (slot: MealSlot) =>
    entries.filter((e) => e.meal_slot === slot);
  return (
    <div className={s.meals}>
      {SLOT_ORDER.filter((slot) => bySlot(slot).length > 0).map((slot) => (
        <section key={slot} className={s.meal} aria-label={SLOT_LABEL[slot]}>
          <span className={s.picture} aria-hidden>
            <Motion kind="meal" name={slot} size={52} />
          </span>
          <div>
            <h4>{SLOT_LABEL[slot]}</h4>
            <ul className={s.foods}>
              {bySlot(slot).map((e) => {
                const serving = servingText(e);
                return (
                  <li key={e.id} className={s.food}>
                    <b>{e.food_name}</b>
                    <span className={s.foodMeta}>
                      {serving && <span>{serving}</span>}
                      <span>{SOURCE_LABEL[e.source]}</span>
                    </span>
                    <small>{nutrientText(e)}</small>
                    {e.note && <small>Her note: {e.note}</small>}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
}

/** One day: what she logged, the score it earned and, on request, how each nutrient counted. */
export function DayCard({ day }: { day: DayScore }) {
  const [open, setOpen] = useState(false);
  const logged = day.status === "scored";
  return (
    <article
      className={s.day}
      data-logged={logged}
      aria-label={dayTitle(day.date)}
    >
      <div className={s.dayHead}>
        <h3>{dayTitle(day.date)}</h3>
        {logged ? (
          day.score !== null ? (
            <span className={s.score}>Score {day.score} out of 100</span>
          ) : (
            <span className={s.score} data-empty="true">
              No score
            </span>
          )
        ) : (
          <span className={s.score} data-empty="true">
            Nothing logged
          </span>
        )}
      </div>
      <p className={s.explain}>{day.explanation}</p>
      {logged && (
        <>
          <Meals entries={day.entries} />
          <div className={s.toggle}>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? "Hide how it was scored" : "Show how it was scored"}
            </button>
          </div>
          {open && (
            <div aria-label="How it was scored" role="group">
              <ul className={s.parts}>
                {day.components.map((c) => (
                  <li key={c.nutrient} className={s.part} aria-label={c.label}>
                    <div className={s.partHead}>
                      <b>{c.label}</b>
                      {c.status && (
                        <span
                          className={s.state}
                          data-tone={STATUS_TONE[c.status]}
                        >
                          {STATUS_TEXT[c.status]}
                        </span>
                      )}
                    </div>
                    <p>{componentText(c)}</p>
                    {c.why && <small>{c.why}</small>}
                  </li>
                ))}
              </ul>
              {day.carbohydrate_share_of_energy !== null && (
                <p className={s.share}>
                  Carbohydrate was {day.carbohydrate_share_of_energy}% of the
                  energy counted.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </article>
  );
}
