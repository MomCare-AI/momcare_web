"use client";

import Link from "next/link";
import { use } from "react";

import { MessageThread } from "@/features/care-messages/components/MessageThread";
import { useThread } from "@/features/care-messages/hooks";
import { usePageTitle } from "@/hooks/usePageTitle";
import { BackButton } from "@/shared/ui/BackButton";
import { PageHeader } from "@/shared/ui/PageHeader";

import { usePortal } from "../../portal";

export default function MessageThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { org } = usePortal();
  // The same query the thread below runs (one request): her name and MRN come with it.
  const patient = useThread(id).data?.pages[0]?.patient ?? null;
  usePageTitle(patient ? `Messages: ${patient.name}` : "Messages");
  return (
    <>
      <BackButton label="Messages" />
      <PageHeader
        title={patient?.name ?? "Messages"}
        description={patient?.mrn ? `MRN ${patient.mrn}` : undefined}
        actions={
          <Link href={`/dashboard/patients/${id}`} className="mc-btn-ghost">
            Her record
          </Link>
        }
      />
      <MessageThread patientId={id} zone={org.timezone || null} />
    </>
  );
}
