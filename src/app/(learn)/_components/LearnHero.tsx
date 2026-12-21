import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import styles from "../learn.module.css";

export type Crumb = { name: string; path: string };

/**
 * Splits a heading into the part set in ink and the part set in blue, the
 * homepage's way. The words themselves never change: the H1 a search engine
 * reads is the same text the page always had.
 */
export function splitTitle(title: string, accent?: string): [string, string] {
  if (accent && title.endsWith(accent)) {
    return [title.slice(0, title.length - accent.length), accent];
  }
  const colon = title.indexOf(": ");
  if (colon > 0) return [title.slice(0, colon + 2), title.slice(colon + 2)];
  return [title, ""];
}

const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** The H1's words, each rising into place on load; the tail in blue. */
function TitleWords({ lead, tail }: { lead: string; tail: string }) {
  const words = [
    ...lead
      .split(" ")
      .filter(Boolean)
      .map((w) => ({ w, blue: false })),
    ...tail
      .split(" ")
      .filter(Boolean)
      .map((w) => ({ w, blue: true })),
  ];
  return (
    <>
      {words.map(({ w, blue }, i) => (
        <Fragment key={i}>
          <span className={styles.hw}>
            <span
              className={`${styles.hwIn} ${blue ? styles.accent : ""}`}
              style={{ "--w": i } as CSSProperties}
            >
              {w}
            </span>
          </span>
          {i < words.length - 1 && " "}
        </Fragment>
      ))}
    </>
  );
}

/** The top of every learn page: where it sits, what it says, a picture. */
export function LearnHero({
  trail,
  eyebrow,
  title,
  accent,
  summary,
  secondary,
  visual,
}: {
  trail: Crumb[];
  eyebrow: string;
  title: string;
  accent?: string;
  summary: ReactNode;
  secondary: { href: string; label: string };
  visual: ReactNode;
}) {
  const [lead, tail] = splitTitle(title, accent);
  return (
    <header className={styles.hero}>
      <div className={styles.heroText}>
        <nav aria-label="Breadcrumb" className={styles.crumbs} style={order(0)}>
          <ol>
            {trail.map((crumb, i) => (
              <li key={crumb.path}>
                {i < trail.length - 1 ? (
                  <Link href={crumb.path}>{crumb.name}</Link>
                ) : (
                  <span aria-current="page">{crumb.name}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <p className={styles.eyebrow} style={order(1)}>
          {eyebrow}
        </p>
        <h1 className={styles.h1}>
          <TitleWords lead={lead} tail={tail} />
        </h1>
        <p className={styles.summary} style={order(3)}>
          {summary}
        </p>
        <div className={styles.actions} style={order(4)}>
          <Link href="/register" className={styles.primary}>
            Register your hospital
          </Link>
          <Link href={secondary.href} className={styles.secondary}>
            {secondary.label}
            <ArrowUpRight size={18} aria-hidden />
          </Link>
        </div>
      </div>
      <div className={styles.heroVisual}>{visual}</div>
    </header>
  );
}
