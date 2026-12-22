"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";

import { readingAge } from "../types";
import {
  levelWord,
  shownValue,
  type VitalKey,
  type VitalPoint,
  type VitalSpec,
} from "../readingLevels";
import s from "./bodyMap.module.css";

/** Where each vital is taken or shows, as a share of the picture. */
const SPOTS: Record<
  VitalKey,
  { x: number; y: number; side: "left" | "right" }
> = {
  stress_score: { x: 0.42, y: 0.115, side: "left" },
  blood_pressure: { x: 0.2, y: 0.43, side: "left" },
  respiratory_rate: { x: 0.42, y: 0.415, side: "left" },
  blood_glucose: { x: 0.4, y: 0.605, side: "left" },
  body_temp_f: { x: 0.6, y: 0.16, side: "right" },
  heart_rate: { x: 0.605, y: 0.44, side: "right" },
  spo2: { x: 0.7, y: 0.52, side: "right" },
  hemoglobin: { x: 0.92, y: 0.7, side: "right" },
  phys_activity_score: { x: 0.72, y: 0.945, side: "right" },
};

export interface BodyValue {
  vital: VitalSpec;
  /** The newest one there is, or null when it was never measured. */
  point: VitalPoint | null;
  /** Left out by a filter: still shown, but faded. */
  faded: boolean;
}

/**
 * The mother's body with every vital beside the place it belongs to: its last
 * value, how serious that is in words and colour, and how old it is. Choosing
 * one shows its history underneath.
 */
export function BodyMap({
  values,
  selected,
  onSelect,
  live,
}: {
  values: BodyValue[];
  selected: VitalKey | null;
  onSelect: (key: VitalKey) => void;
  /** False when an older moment is on show, so "2 h ago" would be wrong. */
  live: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const chips = useRef(new Map<VitalKey, HTMLButtonElement>());
  const spots = useRef(new Map<VitalKey, HTMLSpanElement>());
  const [links, setLinks] = useState<Record<string, string>>({});
  const keys = values.map((v) => v.vital.key).join();

  // The dotted line from a value to its place, measured from where the two
  // really are, so it holds at every width.
  useLayoutEffect(() => {
    const box = root.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const draw = () => {
      const base = box.getBoundingClientRect();
      const next: Record<string, string> = {};
      for (const [key, chip] of chips.current) {
        const spot = spots.current.get(key);
        if (!spot) continue;
        const c = chip.getBoundingClientRect();
        const p = spot.getBoundingClientRect();
        const px = p.left + p.width / 2 - base.left;
        const py = p.top + p.height / 2 - base.top;
        const left = SPOTS[key].side === "left";
        const cx = (left ? c.right : c.left) - base.left;
        const cy = c.top + c.height / 2 - base.top;
        const bend = cx + (px - cx) * 0.45;
        next[key] =
          `M${cx.toFixed(1)} ${cy.toFixed(1)}H${bend.toFixed(1)}L${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      setLinks(next);
    };
    const watch = new ResizeObserver(draw);
    watch.observe(box);
    draw();
    return () => watch.disconnect();
  }, [keys]);

  const side = (which: "left" | "right") => (
    <ul className={s.side} data-side={which}>
      {values
        .filter(({ vital }) => SPOTS[vital.key].side === which)
        .sort((a, b) => SPOTS[a.vital.key].y - SPOTS[b.vital.key].y)
        .map(({ vital, point, faded }) => (
          <li key={vital.key}>
            <button
              ref={(node) => {
                if (node) chips.current.set(vital.key, node);
                else chips.current.delete(vital.key);
              }}
              type="button"
              className={s.chip}
              data-level={point ? (point.level ?? "none") : "missing"}
              data-faded={faded}
              aria-pressed={selected === vital.key}
              onClick={() => onSelect(vital.key)}
            >
              <span className={s.name}>{vital.label}</span>
              {point ? (
                <>
                  <span className={s.value}>
                    {shownValue(point)} <small>{vital.unit}</small>
                  </span>
                  <span className={s.state}>
                    <i aria-hidden />
                    {point.level ? levelWord(point.level) : "Score"}
                    {live &&
                      `, ${readingAge(new Date(point.at).toISOString()).text}`}
                  </span>
                </>
              ) : (
                <span className={s.none}>No reading</span>
              )}
            </button>
          </li>
        ))}
    </ul>
  );

  return (
    <div className={s.map} ref={root}>
      <svg className={s.links} aria-hidden>
        {values.map(({ vital, faded }) => (
          <path
            key={vital.key}
            d={links[vital.key] ?? ""}
            data-on={selected === vital.key}
            data-faded={faded}
          />
        ))}
      </svg>
      {side("left")}
      <div className={s.body}>
        <Image
          src="/images/mother-navy.webp"
          alt="A pregnant woman, one half showing the muscles, the ribs and the baby inside"
          width={1120}
          height={1792}
          sizes="(max-width: 700px) 70vw, 380px"
          priority
        />
        {values.map(({ vital, point, faded }) => (
          <span
            key={vital.key}
            ref={(node) => {
              if (node) spots.current.set(vital.key, node);
              else spots.current.delete(vital.key);
            }}
            className={s.spot}
            data-level={point ? (point.level ?? "none") : "missing"}
            data-on={selected === vital.key}
            data-faded={faded}
            style={{
              left: `${SPOTS[vital.key].x * 100}%`,
              top: `${SPOTS[vital.key].y * 100}%`,
            }}
            aria-hidden
          />
        ))}
      </div>
      {side("right")}
    </div>
  );
}
