/**
 * The learn pages only help if every internal link lands on a real page: a
 * link to a slug that was renamed is a 404 for the reader and a dead end for
 * the crawler that the ladder relies on.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import sitemap from "../sitemap";
import { PLATFORM_MENU, RESOURCES_MENU } from "../components/navMenus";
import { STANDARDS } from "../components/site/standards";
import { linkTargets } from "./_components/RichText";
import { FAQ_PAGES } from "./_content/faqs";
import { GLOSSARY } from "./_content/glossary";
import { TOPICS } from "./_content/topics";
import type { LearnPage } from "./_content/types";

const LEARN_PATHS = [
  ...TOPICS.map((t) => `/${t.slug}`),
  "/faq",
  ...FAQ_PAGES.map((f) => `/faq/${f.slug}`),
  "/glossary",
  ...GLOSSARY.map((g) => `/glossary/${g.slug}`),
];
const KNOWN = new Set(["/", "/register", "/register/ngo", ...LEARN_PATHS]);

function copyOf(page: LearnPage & { faqs?: { answer: string }[] }): string[] {
  return [
    page.summary,
    ...page.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]),
    ...(page.faqs ?? []).map((qa) => qa.answer),
  ];
}

function linksOf(page: LearnPage): string[] {
  const extra = page as LearnPage & {
    next?: { path: string };
    related?: { path: string }[];
  };
  return [
    ...copyOf(page).flatMap(linkTargets),
    ...(extra.next ? [extra.next.path] : []),
    ...(extra.related ?? []).map((r) => r.path),
    ...(page.terms ?? []).map((t) => `/glossary/${t}`),
  ];
}

const ALL: LearnPage[] = [...TOPICS, ...FAQ_PAGES, ...GLOSSARY];

describe("learn pages", () => {
  it("every internal link leads to a real page", () => {
    const broken = ALL.flatMap((page) =>
      linksOf(page)
        .filter((path) => !KNOWN.has(path))
        .map((path) => `${page.slug} -> ${path}`)
    );
    expect(broken).toEqual([]);
  });

  it("every homepage nav dropdown and standards link leads to a real page", () => {
    const broken = [...PLATFORM_MENU, ...RESOURCES_MENU, ...STANDARDS]
      .map((item) => item.href)
      .filter((href) => !KNOWN.has(href));
    expect(broken).toEqual([]);
  });

  it("the Platform dropdown lists every topic page", () => {
    const listed = new Set(PLATFORM_MENU.map((item) => item.href));
    const missing = TOPICS.map((t) => `/${t.slug}`).filter(
      (p) => !listed.has(p)
    );
    expect(missing).toEqual([]);
  });

  it("no slug is used twice", () => {
    const paths = LEARN_PATHS;
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("each topic links to the next rung, and the last to the homepage", () => {
    TOPICS.forEach((topic, i) => {
      const expected = i < TOPICS.length - 1 ? `/${TOPICS[i + 1].slug}` : "/";
      expect(topic.next.path, topic.slug).toBe(expected);
    });
  });

  it("every topic has its own route folder", () => {
    for (const topic of TOPICS) {
      expect(
        existsSync(join(__dirname, topic.slug, "page.tsx")),
        topic.slug
      ).toBe(true);
    }
  });

  it("the sitemap lists every learn page", () => {
    const listed = new Set(
      sitemap().map((entry) => new URL(entry.url).pathname)
    );
    const missing = LEARN_PATHS.filter((path) => !listed.has(path));
    expect(missing).toEqual([]);
  });

  it("titles carry no brand name and descriptions fit a search result", () => {
    for (const page of ALL) {
      expect(page.title, page.slug).not.toMatch(/(·|in) MomCare\??$/);
      expect(page.description.length, page.slug).toBeLessThanOrEqual(200);
    }
  });
});
