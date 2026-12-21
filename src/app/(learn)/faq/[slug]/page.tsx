import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LearnArticle } from "../../_components/LearnArticle";
import { OrbitVisual } from "../../_components/LearnVisuals";
import { learnMetadata } from "../../_components/learnMetadata";
import { FAQ_PAGES, faqBySlug } from "../../_content/faqs";

// Only the questions listed in _content/faqs.ts exist; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return FAQ_PAGES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/faq/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = faqBySlug(slug);
  return page ? learnMetadata(page, `/faq/${slug}`) : {};
}

export default async function FaqQuestionPage({
  params,
}: PageProps<"/faq/[slug]">) {
  const { slug } = await params;
  const page = faqBySlug(slug);
  if (!page) notFound();
  return (
    <LearnArticle
      page={page}
      trail={[
        { name: "Home", path: "/" },
        { name: "FAQ", path: "/faq" },
        { name: page.question, path: `/faq/${slug}` },
      ]}
      related={page.related}
      faqPageSchema={{ question: page.question, answer: page.summary }}
      eyebrow="Question"
      visual={<OrbitVisual links={page.related} />}
      secondary={{ href: "/faq", label: "All questions" }}
    />
  );
}
