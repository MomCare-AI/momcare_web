import Image from "next/image";
import Link from "next/link";
import { Mail } from "lucide-react";
import { PLATFORM_MENU, RESOURCES_MENU } from "./navMenus";

const SUPPORT_EMAIL = "support@momcare.solutions";

const TEAM = [
  { src: "/team/Zaka.png", name: "Zaka Ullah Waheed", role: "Full-stack" },
  { src: "/team/Ahmed.png", name: "Ahmed Nawaz", role: "AI/ML" },
  { src: "/team/Saleha.png", name: "Saleha Aftab Satti", role: "Mobile app" },
];

/**
 * The page's one closing call to action (`#cta`, the nav's "Contact") and the
 * footer. Replaces a mid-page CTA plus a second "Request Demo" card whose
 * email box sent nothing and promised an unsubscribe link and a privacy
 * policy that did not exist. Every link here leads somewhere real.
 */
export function LandingFooter() {
  const year = new Date().getFullYear();
  return (
    <>
      <section id="cta" className="lp-cta" aria-labelledby="lp-cta-title">
        <div className="lp-cta-card">
          <div className="lp-cta-copy">
            <p className="lp-eyebrow lp-eyebrow-light">Get started</p>
            <h2 id="lp-cta-title" className="lp-cta-title">
              Bring MomCare to your hospital
            </h2>
            <p className="lp-cta-body">
              Register your hospital to set up branches, staff and patients.
              NGOs that run ambulances or community health work can apply too.
              Questions first? Email us and the people building it will reply.
            </p>
            <div className="lp-cta-actions">
              <Link href="/register" className="lp-btn lp-btn-light">
                Register your hospital
              </Link>
              <Link href="/register/ngo" className="lp-btn lp-btn-outline">
                Apply as an NGO
              </Link>
              <a href={`mailto:${SUPPORT_EMAIL}`} className="lp-cta-mail">
                <Mail size={16} aria-hidden /> {SUPPORT_EMAIL}
              </a>
            </div>
          </div>
          <ul className="lp-cta-team" aria-label="The team">
            {TEAM.map((p) => (
              <li key={p.name}>
                <Image
                  src={p.src}
                  alt=""
                  width={56}
                  height={56}
                  className="lp-cta-avatar"
                />
                <span className="lp-cta-name">{p.name}</span>
                <span className="lp-cta-role">{p.role}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <Image
              src="/avatars/logo.png"
              alt="MomCare"
              width={140}
              height={34}
              style={{ height: 34, width: "auto", objectFit: "contain" }}
            />
            <p className="lp-footer-disclaimer">
              <strong>Medical disclaimer:</strong> MomCare is a monitoring
              platform, not emergency care. In an emergency in Pakistan call
              1122 (Rescue) or 115 (Edhi), or your local emergency number
              elsewhere.
            </p>
            <p className="lp-footer-disclaimer">
              Clinical limits are cited but not yet reviewed by an obstetrician.
              MomCare is not HIPAA or ISO 27001 certified.
            </p>
          </div>

          <nav className="lp-footer-col" aria-label="Platform">
            <h3>Platform</h3>
            {PLATFORM_MENU.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.title}
              </Link>
            ))}
          </nav>

          <nav className="lp-footer-col" aria-label="Learn">
            <h3>Learn</h3>
            {RESOURCES_MENU.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.title}
              </Link>
            ))}
            <Link href="#about">About MomCare</Link>
            <Link href="#built">Our team</Link>
          </nav>

          <nav className="lp-footer-col" aria-label="Get started">
            <h3>Get started</h3>
            <Link href="/register">Register a hospital</Link>
            <Link href="/register/ngo">Apply as an NGO</Link>
            <Link href="/login">Log in</Link>
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </nav>
        </div>

        <div className="lp-footer-bottom">
          <p>© {year} MomCare. All rights reserved.</p>
          <p>Remote maternal health monitoring for hospitals and NGOs.</p>
        </div>
      </footer>
    </>
  );
}
