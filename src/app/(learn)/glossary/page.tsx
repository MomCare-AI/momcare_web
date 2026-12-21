import type { Metadata } from "next";
import Link from "next/link";
import { breadcrumbJsonLd } from "@/core/config/jsonLd";
import { GLOSSARY } from "../_content/glossary";
import { ArrowUpRight } from "lucide-react";
import { LearnCta } from "../_components/LearnArticle";
import { LearnHero } from "../_components/LearnHero";
import { OrbitVisual } from "../_components/LearnVisuals";
import styles from "../learn.module.css";

const title = "Maternal Health Glossary";
const description =
  "Plain definitions of maternal health terms: preeclampsia, gestational age, EDD, EPDS, PHQ-9, antenatal care contacts, postpartum haemorrhage, anaemia and more.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/glossary" },
  openGraph: {
    title,
    description,
    url: "/glossary",
    type: "website",
    siteName: "MomCare",
    images: [
      { url: "/og-image.png", width: 1200, height: 630, alt: "MomCare" },
    ],
  },
};

export default function GlossaryHub() {
  const terms = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term));
  const trail = [
    { name: "Home", path: "/" },
    { name: "Glossary", path: "/glossary" },
  ];
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd(trail)),
        }}
      />
      <LearnHero
        trail={trail}
        eyebrow="Resources"
        title="Maternal health glossary"
        accent="glossary"
        summary="Plain definitions, each with its source and what it means in MomCare."
        secondary={{ href: "/faq", label: "Questions and answers" }}
        visual={
          <OrbitVisual
            center="A–Z"
            links={terms.slice(0, 3).map((t) => ({
              path: `/glossary/${t.slug}`,
              anchor: t.term,
            }))}
          />
        }
      />
      <ul className={styles.hubGrid}>
        {terms.map((t) => (
          <li key={t.slug} className={styles.reveal}>
            <Link href={`/glossary/${t.slug}`} className={styles.hubCard}>
              <span className={styles.hubTop}>
                <span className={styles.letter}>{t.term.charAt(0)}</span>
                <ArrowUpRight size={20} aria-hidden />
              </span>
              <strong>{t.term}</strong>
              <span>{t.description}</span>
            </Link>
          </li>
        ))}
      </ul>
      <LearnCta />
    </>
  );
}
