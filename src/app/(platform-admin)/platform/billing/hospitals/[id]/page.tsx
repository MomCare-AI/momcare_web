import { HospitalBilling } from "@/features/platform-admin/billing/components/HospitalBilling";

export default async function HospitalBillingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <HospitalBilling id={id} />;
}
