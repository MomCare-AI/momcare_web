import type { Metadata } from "next";
import Link from "next/link";
import { breadcrumbJsonLd } from "@/core/config/jsonLd";
import { FAQ_PAGES } from "../_content/faqs";
import { ArrowUpRight } from "lucide-react";
import { LearnCta } from "../_components/LearnArticle";
import { LearnHero } from "../_components/LearnHero";
import { OrbitVisual } from "../_components/LearnVisuals";
import styles from "../learn.module.css";

const title = "MomCare Questions and Answers";
const description =
  "Answers about MomCare's remote pregnancy monitoring: data separation between hospitals, risk scoring, escalation, SOS, NGOs, postnatal care and hardware.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/faq" },
  openGraph: {
    title,
    description,
    url: "/faq",
    type: "website",
    siteName: "MomCare",
    images: [
      { url: "/og-image.png", width: 1200, height: 630, alt: "MomCare" },
    ],
  },
};

export default function FaqHub() {
  const trail = [
    { name: "Home", path: "/" },
    { name: "FAQ", path: "/faq" },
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
        title="Questions and answers"
        accent="and answers"
        summary="Each question has its own page with the full answer: how data stays separate, how readings are scored, who is told when, and what MomCare does not do yet."
        secondary={{ href: "/glossary", label: "Maternal health glossary" }}
        visual={
          <OrbitVisual
            center="?"
            links={FAQ_PAGES.slice(0, 3).map((f) => ({
              path: `/faq/${f.slug}`,
              anchor: f.question,
            }))}
          />
        }
      />
      <ol className={styles.hubGrid}>
        {FAQ_PAGES.map((f, i) => (
          <li key={f.slug} className={styles.reveal}>
            <Link href={`/faq/${f.slug}`} className={styles.hubCard}>
              <span className={styles.hubTop}>
                {String(i + 1).padStart(2, "0")}
                <ArrowUpRight size={20} aria-hidden />
              </span>
              <strong>{f.question}</strong>
              <span>{f.description}</span>
            </Link>
          </li>
        ))}
      </ol>
      <LearnCta />
    </>
  );
}
