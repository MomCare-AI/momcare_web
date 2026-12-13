import { TopicArticle, topicMetadata } from "../_components/TopicArticle";

const SLUG = "wearable-pregnancy-vitals-band";

export const metadata = topicMetadata(SLUG);

export default function Page() {
  return <TopicArticle slug={SLUG} />;
}
