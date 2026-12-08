import { AnnouncementDetail } from "@/features/platform-admin/announcements/components/AnnouncementDetail";

export default async function AnnouncementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AnnouncementDetail id={id} />;
}
