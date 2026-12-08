import { ContentKeyDetail } from "@/features/platform-admin/content/components/ContentKeyDetail";

export default async function ContentKeyPage({
  params,
}: {
  params: Promise<{ type: string; key: string }>;
}) {
  const { type, key } = await params;
  let name = key;
  try {
    name = decodeURIComponent(key);
  } catch {
    // keep it as sent; the server will say if it is not a key
  }
  return <ContentKeyDetail type={type} keyName={name} />;
}
