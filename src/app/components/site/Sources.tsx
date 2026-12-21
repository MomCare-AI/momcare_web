"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Heading, Reveal, Stagger, StaggerItem } from "./motion";
import { STANDARDS } from "./standards";
import ui from "./site.module.css";
import s from "./Sources.module.css";

/** Built on published guidance (`#sources`): every rule with its source. */
export function Sources() {
  return (
    <section
      id="sources"
      className={`${ui.section} ${ui.grey}`}
      aria-labelledby="sources-title"
    >
      <div className={s.head}>
        <div>
          <Reveal>
            <p className={ui.eyebrow}>Built on published guidance</p>
          </Reveal>
          <Heading
            id="sources-title"
            text="Sources you can check, [[not claims to trust.]]"
          />
        </div>
        <Reveal delay={0.1}>
          <p className={ui.lead}>
            Every clinical rule names its source. None of it has been reviewed
            by an obstetrician yet, and we say so.
          </p>
        </Reveal>
      </div>
      <Stagger className={s.grid}>
        {STANDARDS.map(({ icon: Icon, title, source, href }) => (
          <StaggerItem key={title}>
            <Link href={href} className={s.card}>
              <span className={s.icon} aria-hidden>
                <Icon size={22} strokeWidth={1.9} />
              </span>
              <span className={s.title}>{title}</span>
              <span className={s.source}>{source}</span>
              <ArrowUpRight size={20} aria-hidden className={s.arrow} />
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
