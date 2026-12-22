import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import s from "./lead.module.css";
import type { DotTone } from "./parts";

/**
 * The first card of a detail page, and its only coloured one: what this is,
 * the state it is in, and what can be done with it.
 */
export function Lead({
  Icon,
  tone = "ink",
  surface = "soft",
  title,
  badges,
  sub,
  children,
  actions,
}: {
  Icon: LucideIcon;
  tone?: DotTone;
  surface?: "soft" | "leaf" | "ink" | "main";
  title: string;
  badges?: ReactNode;
  /** One line under the title. */
  sub?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className={`mc-tone-${surface} ${s.lead}`}>
      <span className="mc-dot" data-tone={tone}>
        <Icon size={28} strokeWidth={1.8} aria-hidden />
      </span>
      <div className={s.text}>
        <h1 className={s.title}>{title}</h1>
        {(badges || sub) && (
          <div className={s.meta}>
            {sub && <span>{sub}</span>}
            {badges}
          </div>
        )}
        {children && <div className={s.more}>{children}</div>}
      </div>
      {actions && <div className={s.actions}>{actions}</div>}
    </section>
  );
}
