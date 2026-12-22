"use client";

import type { CSSProperties, ReactNode } from "react";

import { useNow } from "@/shared/lib/useNow";
import { todayIn } from "@/shared/lib/zoned";

import { hoursFor, minutesOf, placeOnDay } from "../schedule";
import s from "./schedule.module.css";

const HOUR = 72;

export interface ScheduleItem {
  id: string;
  starts_at: string;
  ends_at: string;
}

export type BlockTone = "main" | "soft" | "green" | "high" | "quiet";

export interface Block {
  /** Said by a screen reader and in the tooltip: who, when and what. */
  name: string;
  title: ReactNode;
  line?: ReactNode;
  icon?: ReactNode;
  tone: BlockTone;
}

/**
 * A day or a week as a schedule: hours down the side, a column for each day or
 * each clinician, and every visit as long as it takes. Shown where there is
 * room for it; the list under it holds the same visits with their buttons.
 */
export function Schedule<T extends ScheduleItem>({
  label,
  columns,
  zone,
  zoneOf,
  block,
  picked,
  onPick,
}: {
  label: string;
  columns: {
    key: string;
    head: ReactNode;
    items: T[];
    /** The column holds today: the time now is marked on it. */
    today?: boolean;
  }[];
  /** The hospital's own clock, for the line that marks the time now. */
  zone: string | null;
  zoneOf: (item: T) => string | null;
  block: (item: T) => Block;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const now = useNow();
  const placed = columns.map((c) => ({
    ...c,
    placed: placeOnDay(c.items, zoneOf),
  }));
  const { from, to } = hoursFor(placed.flatMap((c) => c.placed));
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const top = (minutes: number) => ((minutes - from * 60) / 60) * HOUR;
  const nowMinutes = minutesOf(new Date(now).toISOString(), zone);
  const nowShown = nowMinutes >= from * 60 && nowMinutes <= to * 60;

  return (
    <div className={s.scroll} role="group" aria-label={label}>
      <div
        className={s.grid}
        style={{ "--columns": columns.length } as CSSProperties}
      >
        <div className={s.corner} />
        {columns.map((c) => (
          <div key={c.key} className={s.head} data-today={c.today || undefined}>
            {c.head}
          </div>
        ))}
        <div
          className={s.hours}
          style={{ height: (to - from) * HOUR }}
          aria-hidden
        >
          {hours.map((h) => (
            <span key={h} style={{ top: (h - from) * HOUR }}>
              {String(h).padStart(2, "0")}:00
            </span>
          ))}
        </div>
        {placed.map((c) => (
          <div
            key={c.key}
            className={s.column}
            data-today={c.today || undefined}
            style={{ height: (to - from) * HOUR }}
          >
            {hours.map((h) => (
              <i key={h} style={{ top: (h - from) * HOUR }} aria-hidden />
            ))}
            {c.today && nowShown && (
              <span
                className={s.now}
                style={{ top: top(nowMinutes) }}
                aria-hidden
              />
            )}
            {c.placed.map((p) => {
              const b = block(p.item);
              const width = 100 / p.lanes;
              return (
                <button
                  key={p.item.id}
                  type="button"
                  className={s.block}
                  data-tone={b.tone}
                  data-short={p.end - p.start < 40 || undefined}
                  aria-label={b.name}
                  aria-pressed={picked === p.item.id}
                  title={b.name}
                  onClick={() => onPick(p.item.id)}
                  style={{
                    top: top(p.start) + 2,
                    height: Math.max(34, top(p.end) - top(p.start) - 4),
                    left: `calc(${p.lane * width}% + 4px)`,
                    width: `calc(${width}% - 8px)`,
                  }}
                >
                  {b.icon}
                  <span>
                    <b>{b.title}</b>
                    {b.line && <small>{b.line}</small>}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Whether a plain date is today on the hospital's calendar. */
export const isToday = (date: string, zone: string | null) =>
  date === todayIn(zone);
