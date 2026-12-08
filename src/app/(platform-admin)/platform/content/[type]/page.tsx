import { ContentKeys } from "@/features/platform-admin/content/components/ContentKeys";

export default async function ContentTypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  return <ContentKeys type={type} />;
}
