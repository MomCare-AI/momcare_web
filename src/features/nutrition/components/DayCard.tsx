"use client";

import { useState } from "react";

import { Card, CardBody } from "@/shared/ui/Card";

import type { DayScore, MealSlot, NutritionEntry } from "../types";
import {
  SLOT_LABEL,
  SLOT_ORDER,
  SOURCE_LABEL,
  STATUS_BADGE,
  STATUS_TEXT,
  componentText,
  dayTitle,
  nutrientText,
  servingText,
} from "../words";

function Meals({ entries }: { entries: NutritionEntry[] }) {
  const bySlot = (slot: MealSlot) =>
    entries.filter((e) => e.meal_slot === slot);
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {SLOT_ORDER.filter((s) => bySlot(s).length > 0).map((slot) => (
        <section key={slot} aria-label={SLOT_LABEL[slot]}>
          <div className="mc-label" style={{ marginBottom: 4 }}>
            {SLOT_LABEL[slot]}
          </div>
          <div className="mc-rows">
            {bySlot(slot).map((e) => (
              <div key={e.id} className="mc-row">
                <div className="mc-main">
                  <div className="mc-title">{e.food_name}</div>
                  <div className="mc-meta">
                    {[servingText(e), SOURCE_LABEL[e.source]]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                  <div className="mc-hint">{nutrientText(e)}</div>
                  {e.note && <div className="mc-hint">Her note: {e.note}</div>}
                </div>
              </div>
            ))}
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
    <Card style={{ marginBottom: 14 }}>
      <CardBody>
        <article aria-label={dayTitle(day.date)}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <h3 className="mc-card-title" style={{ margin: 0 }}>
              {dayTitle(day.date)}
            </h3>
            {logged ? (
              day.score !== null ? (
                <span className="mc-badge mc-badge-info">
                  Score {day.score} out of 100
                </span>
              ) : (
                <span className="mc-badge mc-badge-neutral">No score</span>
              )
            ) : (
              <span className="mc-badge mc-badge-neutral">Nothing logged</span>
            )}
          </div>
          {!logged ? (
            <p className="mc-hint" style={{ marginBottom: 0 }}>
              {day.explanation}
            </p>
          ) : (
            <>
              <p className="mc-meta" style={{ marginBottom: 10 }}>
                {day.explanation}
              </p>
              <Meals entries={day.entries} />
              <div style={{ marginTop: 12 }}>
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
                <div
                  className="mc-rows"
                  style={{ marginTop: 10 }}
                  aria-label="How it was scored"
                >
                  {day.components.map((c) => (
                    <div
                      key={c.nutrient}
                      className="mc-row"
                      aria-label={c.label}
                    >
                      <div className="mc-main">
                        <div className="mc-title">
                          {c.label}
                          {c.status && (
                            <>
                              {" "}
                              <span
                                className={`mc-badge ${STATUS_BADGE[c.status]}`}
                              >
                                {STATUS_TEXT[c.status]}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="mc-meta">{componentText(c)}</div>
                        {c.why && <div className="mc-hint">{c.why}</div>}
                      </div>
                    </div>
                  ))}
                  {day.carbohydrate_share_of_energy !== null && (
                    <p className="mc-hint" style={{ margin: "6px 0 0" }}>
                      Carbohydrate was {day.carbohydrate_share_of_energy}% of
                      the energy counted.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </article>
      </CardBody>
    </Card>
  );
}
