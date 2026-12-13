import { TopicArticle, topicMetadata } from "../_components/TopicArticle";

const SLUG = "epds-screening-software";

export const metadata = topicMetadata(SLUG);

export default function Page() {
  return <TopicArticle slug={SLUG} />;
}
