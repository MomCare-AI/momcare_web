"use client";

import { SymptomReportsList } from "@/features/symptoms/components/SymptomReportsList";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function SymptomReportsPage() {
  usePageTitle("Symptom reports");
  return <SymptomReportsList />;
}
