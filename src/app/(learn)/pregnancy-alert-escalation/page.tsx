import { TopicArticle, topicMetadata } from "../_components/TopicArticle";

const SLUG = "pregnancy-alert-escalation";

export const metadata = topicMetadata(SLUG);

export default function Page() {
  return <TopicArticle slug={SLUG} />;
}
