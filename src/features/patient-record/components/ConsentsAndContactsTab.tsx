"use client";

import { ConsentsPanel } from "./ConsentsPanel";
import { ContactsPanel } from "./ContactsPanel";

/** Her consents and her emergency contacts: the two lists that decide who may be told what. */
export function ConsentsAndContactsTab({
  patientId,
  zone,
}: {
  patientId: string;
  zone: string | null;
}) {
  return (
    <>
      <ConsentsPanel patientId={patientId} zone={zone} canRecord />
      <ContactsPanel patientId={patientId} canEdit />
    </>
  );
}
