"use client";

import { MfaSection } from "./MfaSection";
import { SessionsSection } from "./SessionsSection";

/**
 * The signed-in person's own security: where they are signed in, and (administrators only) two-step sign-in.
 * Nothing here concerns anyone else's account, and the server decides what each person may do.
 */
export function SecurityTab({ canManage }: { canManage: boolean }) {
  return (
    <div className="ngo-stack">
      <SessionsSection />
      {canManage && <MfaSection />}
    </div>
  );
}
