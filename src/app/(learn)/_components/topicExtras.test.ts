/**
 * The line set over each topic page's photo is a quotation from that page.
 * If the copy changes, the quotation must change with it, or the picture
 * would say something the page no longer does.
 */
import { describe, expect, it } from "vitest";
import { plainText } from "./RichText";
import { TOPICS } from "../_content/topics";
import { TOPIC_EXTRAS } from "./topicExtras";

const copyOf = (slug: string) => {
  const t = TOPICS.find((x) => x.slug === slug);
  if (!t) return "";
  return plainText(
    [
      t.summary,
      ...t.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]),
    ].join(" ")
  ).toLowerCase();
};

describe("topic page extras", () => {
  it("exist for every topic page and for nothing else", () => {
    expect(Object.keys(TOPIC_EXTRAS).sort()).toEqual(
      TOPICS.map((t) => t.slug).sort()
    );
  });

  it.each(Object.entries(TOPIC_EXTRAS))(
    "%s highlights words its summary really has",
    (slug, extra) => {
      const summary = plainText(
        TOPICS.find((x) => x.slug === slug)?.summary ?? ""
      );
      expect(summary).toContain(extra.mark);
    }
  );

  it.each(Object.entries(TOPIC_EXTRAS))(
    "%s quotes its own page word for word",
    (slug, extra) => {
      const line = extra.line.replace(/\.$/, "").toLowerCase();
      expect(copyOf(slug)).toContain(line);
    }
  );
});
