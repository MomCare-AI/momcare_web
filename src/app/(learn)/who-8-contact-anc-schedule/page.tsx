import { TopicArticle, topicMetadata } from "../_components/TopicArticle";

const SLUG = "who-8-contact-anc-schedule";

export const metadata = topicMetadata(SLUG);

export default function Page() {
  return <TopicArticle slug={SLUG} />;
}
