import { SiteNav } from "../components/nav/SiteNav";
import { SiteFooter } from "../components/site/SiteFooter";
import { TextIn } from "./_components/TextIn";
import "../landing.css";
import styles from "./learn.module.css";

/**
 * The public learn pages: topic pages, the FAQ and the glossary. They wear
 * the homepage's menu, colours and footer, so the site reads as one. Every
 * page here is reachable from every other through the footer, so a crawler
 * that lands on one finds them all without relying on the sitemap.
 */
export default function LearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`landing ${styles.shell}`}>
      <SiteNav />
      <main className={styles.main}>{children}</main>
      <SiteFooter />
      <TextIn />
    </div>
  );
}
