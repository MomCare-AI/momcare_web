"use client";

import { LabQueue } from "@/features/labs/components/LabQueue";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function LabReportsPage() {
  usePageTitle("Lab reports");
  return <LabQueue />;
}
