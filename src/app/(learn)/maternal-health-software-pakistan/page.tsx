import { TopicArticle, topicMetadata } from "../_components/TopicArticle";

const SLUG = "maternal-health-software-pakistan";

export const metadata = topicMetadata(SLUG);

export default function Page() {
  return <TopicArticle slug={SLUG} />;
}
