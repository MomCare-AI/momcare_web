import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LearnArticle } from "../../_components/LearnArticle";
import { OrbitVisual } from "../../_components/LearnVisuals";
import { learnMetadata } from "../../_components/learnMetadata";
import { GLOSSARY, termBySlug } from "../../_content/glossary";

// Only the terms listed in _content/glossary.ts exist; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return GLOSSARY.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/glossary/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const term = termBySlug(slug);
  return term ? learnMetadata(term, `/glossary/${slug}`) : {};
}

export default async function GlossaryTermPage({
  params,
}: PageProps<"/glossary/[slug]">) {
  const { slug } = await params;
  const term = termBySlug(slug);
  if (!term) notFound();
  return (
    <LearnArticle
      page={term}
      trail={[
        { name: "Home", path: "/" },
        { name: "Glossary", path: "/glossary" },
        { name: term.term, path: `/glossary/${slug}` },
      ]}
      related={term.related}
      eyebrow="Glossary"
      visual={<OrbitVisual center={term.term.charAt(0)} links={term.related} />}
      secondary={{ href: "/glossary", label: "All terms" }}
    />
  );
}
