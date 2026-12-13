import type { MetadataRoute } from "next";
import { SITE_URL } from "@/core/config/siteUrl";
import { FAQ_PAGES } from "./(learn)/_content/faqs";
import { GLOSSARY } from "./(learn)/_content/glossary";
import { TOPICS } from "./(learn)/_content/topics";

// Only the pages that are actually indexable. Auth flows (login,
// forgot-password, invite/reset-password links) and the entire portal are
// noindex - listing them here would just tell crawlers to spend budget on
// pages we've told them not to index.
// A fixed date, moved by hand when these pages' content really changes. A
// `new Date()` here made every page claim to have changed at every request,
// which search engines learn to ignore.
const LAST_CONTENT_UPDATE = new Date("2026-12-13");
// The learn pages (topic, FAQ, glossary), first published on this date.
const LEARN_UPDATE = new Date("2026-12-13");

export default function sitemap(): MetadataRoute.Sitemap {
  const learn = (path: string, priority: number) => ({
    url: `${SITE_URL}${path}`,
    lastModified: LEARN_UPDATE,
    changeFrequency: "monthly" as const,
    priority,
  });
  return [
    {
      url: SITE_URL,
      lastModified: LAST_CONTENT_UPDATE,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/register`,
      lastModified: LAST_CONTENT_UPDATE,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/register/ngo`,
      lastModified: LAST_CONTENT_UPDATE,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    ...TOPICS.map((t) => learn(`/${t.slug}`, 0.8)),
    learn("/faq", 0.6),
    ...FAQ_PAGES.map((f) => learn(`/faq/${f.slug}`, 0.5)),
    learn("/glossary", 0.6),
    ...GLOSSARY.map((g) => learn(`/glossary/${g.slug}`, 0.5)),
  ];
}
