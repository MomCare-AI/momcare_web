"use client";

import type { ReactNode } from "react";
import { Search, X } from "lucide-react";

import s from "./lookup.module.css";

/**
 * The top of quick lookup: what is being looked for, one large search field,
 * and how many there are. The page's only coloured card.
 */
export function LookupHero({
  areas,
  title,
  hint,
  label,
  placeholder,
  value,
  onChange,
  numbers,
  quick,
}: {
  /** The three areas to look in (the page's tabs). */
  areas?: ReactNode;
  title: string;
  hint: string;
  /** Names the field for screen readers. */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  numbers: { label: string; value: number | string }[];
  /** A few people or bands one press away, under the field. */
  quick?: ReactNode;
}) {
  return (
    <section className={`mc-tone-main ${s.hero}`}>
      <div className={s.search}>
        {areas}
        <h2 className={s.title}>{title}</h2>
        <div className={s.field}>
          <Search size={22} strokeWidth={1.9} aria-hidden />
          <input
            maxLength={100}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            aria-label={label}
            autoComplete="off"
          />
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              aria-label="Clear the search"
            >
              <X size={20} strokeWidth={1.9} aria-hidden />
            </button>
          )}
        </div>
        <p className={s.hint}>{hint}</p>
        {quick}
      </div>
      <ul className={s.numbers}>
        {numbers.map((n) => (
          <li key={n.label}>
            <b className="mc-kpi-number">{n.value}</b>
            <span>{n.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
