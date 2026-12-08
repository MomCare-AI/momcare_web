"use client";

import { SupportDesk } from "@/features/hospital-support/components/SupportDesk";
import { usePageTitle } from "@/hooks/usePageTitle";

import { usePortal } from "../portal";

export default function SupportPage() {
  usePageTitle("Support");
  const { org } = usePortal();
  return <SupportDesk zone={org.timezone || null} />;
}
