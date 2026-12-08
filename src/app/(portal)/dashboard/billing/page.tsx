"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { BillingPage } from "@/features/hospital-billing/components/BillingPage";
import { usePageTitle } from "@/hooks/usePageTitle";

import { usePortal } from "../portal";

export default function BillingRoute() {
  usePageTitle("Plan & billing");
  const { org, isHospitalAdmin } = usePortal();
  const router = useRouter();
  // The server answers 403 to anyone else; sending them back keeps them off an empty error page.
  useEffect(() => {
    if (!isHospitalAdmin) router.replace("/dashboard");
  }, [isHospitalAdmin, router]);
  if (!isHospitalAdmin) return null;
  return <BillingPage zone={org.timezone || null} />;
}
