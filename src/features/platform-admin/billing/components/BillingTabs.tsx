"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  {
    href: "/platform/billing",
    label: "Invoices",
    match: ["/platform/billing/invoices"],
  },
  { href: "/platform/billing/plans", label: "Plans", match: [] },
  { href: "/platform/billing/usage", label: "Usage", match: [] },
];

/** The three views of billing. A hospital's own billing page belongs to none of them. */
export function BillingTabs() {
  const pathname = usePathname();
  return (
    <nav className="mc-tabs" aria-label="Billing">
      {TABS.map((t) => {
        const current =
          pathname === t.href ||
          t.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
        return (
          <Link
            key={t.href}
            href={t.href}
            className="mc-tab"
            aria-current={current ? "page" : undefined}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
