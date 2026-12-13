import { TopicArticle, topicMetadata } from "../_components/TopicArticle";

const SLUG = "remote-pregnancy-monitoring";

export const metadata = topicMetadata(SLUG);

export default function Page() {
  return <TopicArticle slug={SLUG} />;
}
