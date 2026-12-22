import type { ReactNode } from "react";

import { Face } from "@/shared/faces/Face";

import s from "./personBanner.module.css";

/**
 * A member of staff at the top of a page or a window: their character, name,
 * role and the few facts about them, with the page's own controls beside it.
 */
export function PersonBanner({
  id,
  gender,
  name,
  role,
  facts = [],
  note,
  children,
  className,
}: {
  /** The account's id, the same one every list uses, so the character matches. */
  id: string;
  gender?: string | null;
  name: string;
  role: ReactNode;
  /** Short facts under the name; empty ones are left out. */
  facts?: { icon?: ReactNode; text: ReactNode }[];
  /** One short line under the facts. */
  note?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`${s.banner}${className ? ` ${className}` : ""}`}
      aria-label={name}
    >
      <span className={s.stage} aria-hidden>
        <Face
          kind="staff"
          id={id}
          gender={gender}
          crop="bust"
          alive
          size={220}
        />
      </span>
      <div className={s.text}>
        <h2>{name}</h2>
        <p className={s.role}>{role}</p>
        {facts.length > 0 ? (
          <ul className={s.facts}>
            {facts.map((fact, i) => (
              <li key={i}>
                {fact.icon}
                <span>{fact.text}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {note ? <p className={s.note}>{note}</p> : null}
      </div>
      {children ? <div className={s.side}>{children}</div> : null}
    </section>
  );
}
