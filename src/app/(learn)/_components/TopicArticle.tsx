import type { Metadata } from "next";
import { topicBySlug } from "../_content/topics";
import { LearnArticle } from "./LearnArticle";
import { TopicVisual } from "./LearnVisuals";
import { TOPIC_EXTRAS } from "./topicExtras";
import { learnMetadata } from "./learnMetadata";

export function topicMetadata(slug: string): Metadata {
  return learnMetadata(topicBySlug(slug), `/${slug}`);
}

/** The end of each topic's H1 set in blue (a colon splits the rest). */
const ACCENT: Record<string, string> = {
  "wearable-pregnancy-vitals-band": "in pregnancy",
  "preeclampsia-remote-bp-monitoring": "for preeclampsia risk",
  "who-8-contact-anc-schedule": "antenatal care schedule",
  "epds-screening-software": "with EPDS and PHQ-9",
  "maternal-health-software-pakistan": "for hospitals in Pakistan",
  "remote-pregnancy-monitoring": "for hospitals and NGOs",
};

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
      eyebrow={hub ? "The platform" : "Platform"}
      accent={ACCENT[slug]}
      visual={<TopicVisual slug={slug} />}
      secondary={{ href: "/#engine", label: "See how it works" }}
      extra={TOPIC_EXTRAS[slug]}
    />
  );
}
