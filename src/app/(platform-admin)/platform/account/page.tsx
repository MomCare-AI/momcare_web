"use client";

import { KeyRound, LogOut, ShieldCheck } from "lucide-react";

import { NoteCard, Row, Stack } from "@/features/platform-admin/ui/parts";
import { MfaPanel } from "@/features/security/components/MfaPanel";
import { SessionsPanel } from "@/features/security/components/SessionsPanel";
import { PageHeader } from "@/shared/ui/PageHeader";

export default function PlatformAccountPage() {
  return (
    <>
      <PageHeader title="My security" />
      <Row>
        <Stack>
          <MfaPanel />
          <SessionsPanel />
        </Stack>
        <NoteCard
          title="Protect your own console account"
          items={[
            {
              Icon: ShieldCheck,
              text: "A platform administrator can approve hospitals, suspend accounts and see across every organization.",
            },
            {
              Icon: KeyRound,
              text: "So a password alone should not be enough. Turn on two-step sign-in.",
            },
            {
              Icon: LogOut,
              text: "End any session you do not recognise.",
            },
          ]}
        />
      </Row>
    </>
  );
}
