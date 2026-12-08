import { DeskTicketDetail } from "@/features/platform-admin/desk/components/DeskTicketDetail";

export default async function SupportRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DeskTicketDetail id={id} />;
}
