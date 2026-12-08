"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/platform/compliance", label: "Consents" },
  { href: "/platform/compliance/retention", label: "How long data is kept" },
];

export function ComplianceTabs() {
  const pathname = usePathname();
  return (
    <nav className="mc-tabs" aria-label="Compliance">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className="mc-tab"
          aria-current={pathname === t.href ? "page" : undefined}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
