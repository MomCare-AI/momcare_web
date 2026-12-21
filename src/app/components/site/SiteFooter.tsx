"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LogoWordmark } from "@/core/brand/Logo";
import { PLATFORM_MENU, RESOURCES_MENU } from "../navMenus";
import s from "./SiteFooter.module.css";

const SUPPORT_EMAIL = "support@momcare.solutions";

/**
 * The footer under the homepage and every learn page: every learn page is
 * linked from every other, so a crawler that lands on one finds them all.
 */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className={s.footer}>
      <div className={s.cols}>
        <div className={s.brand}>
          <LogoWordmark className={s.logo} />
          <p>
            <strong>Medical disclaimer:</strong> MomCare is a monitoring
            platform, not emergency care. In an emergency, call your local
            emergency number (in Pakistan, 1122 Rescue or 115 Edhi).
          </p>
          <p>
            Clinical limits are cited but not yet reviewed by an obstetrician.
            MomCare is not HIPAA or ISO 27001 certified.
          </p>
        </div>
        <nav className={s.col} aria-label="Platform">
          <h3>Platform</h3>
          {PLATFORM_MENU.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.title}
            </Link>
          ))}
        </nav>
        <nav className={s.col} aria-label="Learn">
          <h3>Learn</h3>
          {RESOURCES_MENU.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.title}
            </Link>
          ))}
          <Link href="/#about">About MomCare</Link>
          <Link href="/#built">Our team</Link>
        </nav>
        <nav className={s.col} aria-label="Get started">
          <h3>Get started</h3>
          <Link href="/register">Register a hospital</Link>
          <Link href="/register/ngo">Apply as an NGO</Link>
          <Link href="/login">Log in</Link>
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </nav>
      </div>
      <div className={s.big} aria-hidden>
        <LogoWordmark labelled={false} className={s.bigLogo} />
      </div>
      <div className={s.bottom}>
        <p>© {year} MomCare. All rights reserved.</p>
        <p>Remote maternal health monitoring for hospitals and NGOs.</p>
        <a
          href="#top"
          className={s.top}
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          Back to top
          <ArrowUpRight size={16} aria-hidden />
        </a>
      </div>
    </footer>
  );
}
