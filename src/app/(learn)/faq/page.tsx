import type { Metadata } from "next";
import Link from "next/link";
import { breadcrumbJsonLd } from "@/core/config/jsonLd";
import { FAQ_PAGES } from "../_content/faqs";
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
  return (
    <div className={styles.article}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "FAQ", path: "/faq" },
            ])
          ),
        }}
      />
      <h1 className={styles.h1}>Questions and answers</h1>
      <p className={styles.hubIntro}>
        Each question has its own page with the full answer.
      </p>
      <ul className={styles.cards}>
        {FAQ_PAGES.map((f) => (
          <li key={f.slug}>
            <Link href={`/faq/${f.slug}`}>
              <strong>{f.question}</strong>
              <span>{f.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
