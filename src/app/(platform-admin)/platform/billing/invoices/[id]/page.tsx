import { InvoiceDetail } from "@/features/platform-admin/billing/components/InvoiceDetail";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InvoiceDetail id={id} />;
}
