"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { CalibrationPage } from "@/features/device-calibration/components/CalibrationPage";
import { usePageTitle } from "@/hooks/usePageTitle";

import { usePortal } from "../../portal";

export default function CalibrationRoute() {
  usePageTitle("Cuff checks");
  const { org, isClinician, isHospitalAdmin } = usePortal();
  const router = useRouter();
  const allowed = isClinician || isHospitalAdmin;
  // The server answers 403 to anyone else; sending them back keeps them off an empty error page.
  useEffect(() => {
    if (!allowed) router.replace("/dashboard/devices");
  }, [allowed, router]);
  if (!allowed) return null;
  return (
    <>
      <p style={{ margin: "0 0 14px" }}>
        <Link href="/dashboard/devices" className="mc-link">
          Back to devices
        </Link>
      </p>
      <CalibrationPage zone={org.timezone || null} canWork={isClinician} />
    </>
  );
}
