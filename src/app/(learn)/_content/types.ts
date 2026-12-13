/**
 * The public "learn" pages: topic pages, one page per question, one page per
 * glossary term. Plain data, rendered by `_components/LearnArticle.tsx`.
 *
 * Paragraphs may hold internal links written as `[anchor text](/path)`. Only
 * site-relative paths are allowed, and `learnLinks.test.ts` fails for any link
 * that does not lead to a real page.
 *
 * Honesty rules for this copy (the landing page's too): no invented clients,
 * deployments or certifications; the clinical thresholds and escalation
 * timings are stated as unreviewed by an obstetrician; the band is stated as
 * not clinically validated. Every number here comes from the backend's own
 * code or its cited source.
 */

export type Section = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type QA = { question: string; answer: string };

export type LearnPage = {
  slug: string;
  /** The <title>: the search phrase first, no brand name. */
  title: string;
  /** The visible H1. */
  h1: string;
  description: string;
  /** Shown first, above the fold: the answer itself. */
  summary: string;
  sections: Section[];
  /** Glossary slugs worth a link from this page. */
  terms?: string[];
  sources?: string[];
};

export type TopicPage = LearnPage & {
  /** The next, broader page up the ladder (a site path). */
  next: { path: string; anchor: string };
  faqs?: QA[];
};

export type FaqPage = LearnPage & {
  question: string;
  /** Pages this answer leads on to. */
  related: { path: string; anchor: string }[];
};

export type GlossaryTerm = LearnPage & {
  term: string;
  related: { path: string; anchor: string }[];
};
