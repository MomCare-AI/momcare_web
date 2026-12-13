import Image from "next/image";
import Link from "next/link";
import { TOPICS } from "./_content/topics";
import styles from "./learn.module.css";

/**
 * The public learn pages: topic pages, the FAQ and the glossary. Every page
 * here is reachable from every other through the footer, so a crawler that
 * lands on one finds them all without relying on the sitemap.
 */
export default function LearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link href="/" aria-label="MomCare home">
          <Image
            src="/avatars/logo.png"
            alt="MomCare"
            width={140}
            height={34}
            style={{ height: 34, width: "auto", objectFit: "contain" }}
          />
        </Link>
        <nav aria-label="Learn" className={styles.headerNav}>
          <Link href="/remote-pregnancy-monitoring">Platform</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/glossary">Glossary</Link>
          <Link href="/register" className={styles.headerCta}>
            Register your hospital
          </Link>
        </nav>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <div className={styles.footerCols}>
          <div>
            <h2>Platform</h2>
            <ul>
              {TOPICS.map((t) => (
                <li key={t.slug}>
                  <Link href={`/${t.slug}`}>{t.h1.split(":")[0]}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Learn</h2>
            <ul>
              <li>
                <Link href="/faq">Questions and answers</Link>
              </li>
              <li>
                <Link href="/glossary">Maternal health glossary</Link>
              </li>
              <li>
                <Link href="/">MomCare home</Link>
              </li>
              <li>
                <Link href="/register">Register your hospital</Link>
              </li>
              <li>
                <Link href="/register/ngo">Register your NGO</Link>
              </li>
            </ul>
          </div>
        </div>
        <p className={styles.disclaimer}>
          <strong>Medical disclaimer:</strong> MomCare is a monitoring platform,
          not a replacement for emergency medical care. In an emergency, call
          your local emergency number at once. The clinical thresholds in
          MomCare have not yet been reviewed by an obstetrician.
        </p>
        <p className={styles.copyright}>
          © {new Date().getFullYear()} MomCare. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
