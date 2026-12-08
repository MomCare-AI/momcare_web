import type { Metadata } from "next";

import { PresencePage } from "@/features/family-presence/components/PresencePage";
import { tokenFrom } from "@/features/family-presence/words";

export const metadata: Metadata = {
  title: "Are you with her?",
  description: "Tell her care team that you are with her.",
  // The address holds a one-time credential: keep it out of search results and out of the Referer header.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  return <PresencePage token={tokenFrom(token)} />;
}
