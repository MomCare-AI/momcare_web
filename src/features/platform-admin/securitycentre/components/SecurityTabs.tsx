"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/platform/security", label: "Overview" },
  { href: "/platform/security/events", label: "Sign-in events" },
  { href: "/platform/security/ip-rules", label: "Admin network allow-list" },
];

export function SecurityTabs() {
  const pathname = usePathname();
  return (
    <nav className="mc-tabs" aria-label="Security">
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
