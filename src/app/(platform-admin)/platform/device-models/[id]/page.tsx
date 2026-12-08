import { DeviceModelDetail } from "@/features/platform-admin/devices/components/DeviceModelDetail";

export default async function DeviceModelPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DeviceModelDetail id={id} />;
}
