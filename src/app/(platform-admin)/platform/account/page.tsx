"use client";

import { MfaPanel } from "@/features/security/components/MfaPanel";
import { SessionsPanel } from "@/features/security/components/SessionsPanel";

export default function PlatformAccountPage() {
  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">My security</h1>
          <p className="mc-sub">
            Protect your own console account. A platform administrator can
            approve hospitals, suspend accounts and see across every
            organization, so a password alone should not be enough.
          </p>
        </div>
      </div>
      <MfaPanel />
      <div style={{ marginTop: 20 }}>
        <SessionsPanel />
      </div>
    </>
  );
}
