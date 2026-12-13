import Link from "next/link";
import { breadcrumbJsonLd, faqJsonLd } from "@/core/config/jsonLd";
import { GLOSSARY } from "../_content/glossary";
import type { LearnPage, QA } from "../_content/types";
import { RichText, plainText } from "./RichText";
import styles from "../learn.module.css";

type Crumb = { name: string; path: string };
type PageLink = { path: string; anchor: string };

/**
 * One learn page: the answer first, then its sections, then where to go next.
 * Server-rendered, no client JavaScript: the whole text is in the HTML a
 * crawler receives.
 */
export function LearnArticle({
  page,
  trail,
  faqs,
  next,
  related,
  faqPageSchema,
}: {
  page: LearnPage;
  trail: Crumb[];
  faqs?: QA[];
  /** The next, broader page up the ladder. */
  next?: PageLink;
  related?: PageLink[];
  /** A question page: its own question and summary as FAQPage data. */
  faqPageSchema?: QA;
}) {
  const terms = (page.terms ?? [])
    .map((slug) => GLOSSARY.find((t) => t.slug === slug))
    .filter((t) => t !== undefined);
  const schemaFaqs = [
    ...(faqPageSchema ? [faqPageSchema] : []),
    ...(faqs ?? []),
  ].map((qa) => ({ question: qa.question, answer: plainText(qa.answer) }));

  return (
    <article className={styles.article}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd(trail)),
        }}
      />
      {schemaFaqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd(schemaFaqs)),
          }}
        />
      )}

      <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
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

      <h1 className={styles.h1}>{page.h1}</h1>
      <p className={styles.summary}>
        <RichText text={page.summary} />
      </p>

      {page.sections.map((section) => (
        <section key={section.heading} className={styles.section}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((p, i) => (
            <p key={i}>
              <RichText text={p} />
            </p>
          ))}
          {section.bullets && (
            <ul>
              {section.bullets.map((b, i) => (
                <li key={i}>
                  <RichText text={b} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {faqs && faqs.length > 0 && (
        <section className={styles.section}>
          <h2>Questions</h2>
          {faqs.map((qa) => (
            <div key={qa.question} className={styles.qa}>
              <h3>{qa.question}</h3>
              <p>
                <RichText text={qa.answer} />
              </p>
            </div>
          ))}
        </section>
      )}

      {terms.length > 0 && (
        <section className={styles.section}>
          <h2>Terms on this page</h2>
          <ul className={styles.chips}>
            {terms.map((t) => (
              <li key={t.slug}>
                <Link href={`/glossary/${t.slug}`}>{t.term}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {related && related.length > 0 && (
        <section className={styles.section}>
          <h2>Read next</h2>
          <ul>
            {related.map((r) => (
              <li key={r.path}>
                <Link href={r.path}>{r.anchor}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {next && (
        <p className={styles.next}>
          Next: <Link href={next.path}>{next.anchor}</Link>
        </p>
      )}

      {page.sources && page.sources.length > 0 && (
        <section className={styles.sources}>
          <h2>Sources</h2>
          <ol>
            {page.sources.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
      )}

      <aside className={styles.cta}>
        <p>Run maternal monitoring at your hospital with MomCare.</p>
        <Link href="/register" className={styles.ctaButton}>
          Register your hospital
        </Link>
      </aside>
    </article>
  );
}
