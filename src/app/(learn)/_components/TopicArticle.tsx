import type { Metadata } from "next";
import { topicBySlug } from "../_content/topics";
import { LearnArticle } from "./LearnArticle";
import { learnMetadata } from "./learnMetadata";

export function topicMetadata(slug: string): Metadata {
  return learnMetadata(topicBySlug(slug), `/${slug}`);
}

/** A topic page: the ladder's rung, linking on to the next, broader one. */
export function TopicArticle({ slug }: { slug: string }) {
  const topic = topicBySlug(slug);
  const hub = slug === "remote-pregnancy-monitoring";
  const trail = [
    { name: "Home", path: "/" },
    ...(hub
      ? []
      : [{ name: "Platform", path: "/remote-pregnancy-monitoring" }]),
    { name: topic.h1.split(":")[0], path: `/${slug}` },
  ];
  return (
    <LearnArticle
      page={topic}
      trail={trail}
      faqs={topic.faqs}
      next={topic.next}
    />
  );
}
