import type { Metadata } from "next";
import Link from "next/link";
import { breadcrumbJsonLd } from "@/core/config/jsonLd";
import { GLOSSARY } from "../_content/glossary";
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
  return (
    <div className={styles.article}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Glossary", path: "/glossary" },
            ])
          ),
        }}
      />
      <h1 className={styles.h1}>Maternal health glossary</h1>
      <p className={styles.hubIntro}>
        Plain definitions, each with its source and what it means in MomCare.
      </p>
      <ul className={styles.cards}>
        {terms.map((t) => (
          <li key={t.slug}>
            <Link href={`/glossary/${t.slug}`}>
              <strong>{t.term}</strong>
              <span>{t.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
