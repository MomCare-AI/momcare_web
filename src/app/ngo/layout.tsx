import type { Metadata } from "next";

import { NgoShell } from "@/features/ngo/components/NgoShell";

// The hospital portal's own stylesheet: the NGO portal is built on the same
// sidebar, page area and design tokens (see NgoShell), then retuned by
// ngo-theme.css for its Tailwind-written pages.
import "../portal.css";
import "./ngo-theme.css";

export const metadata: Metadata = {
  title: "NGO Portal — MomCare",
  robots: { index: false },
};

export default function NgoLayout({ children }: { children: React.ReactNode }) {
  return <NgoShell>{children}</NgoShell>;
}
