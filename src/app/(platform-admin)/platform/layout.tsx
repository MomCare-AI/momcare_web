"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import {
  clearAccessToken,
  logout,
  SessionExpiredError,
} from "@/core/api/authFetch";
import { clearQueryCache } from "@/core/query/queryClient";
import { ConsoleUnavailable } from "@/features/platform-admin/components/ConsoleUnavailable";
import { PlatformShellSkeleton } from "@/features/platform-admin/components/PlatformSkeletons";
import { PlatformShell } from "@/features/platform-admin/components/PlatformShell";
import { useCurrentUser } from "@/features/portal/hooks/usePortalData";
import "../../portal.css";

/**
 * The platform-admin shell — deliberately separate from the hospital
 * portal's `(portal)/dashboard/layout.tsx`, which fetches `/api/organization
 * /me/` unconditionally and would hang on "Loading your hospital…" forever
 * for a platform_admin (`User.organization` is null for this role — see
 * backend CLAUDE.md's Roles section). No org fetch and no hospital-scoped nav:
 * the shared frame (top bar, icon menu, title row) with the console's own
 * pages, drawn by PlatformShell.
 */
function AuthedPlatformLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const userQuery = useCurrentUser();
  const user = userQuery.data;

  useEffect(() => {
    if (userQuery.error instanceof SessionExpiredError) {
      router.replace("/login?expired=1");
    }
  }, [userQuery.error, router]);

  useEffect(() => {
    // Not this role → not this console. A hospital-side user landing here
    // (bookmark, typo) goes back to their own portal rather than seeing a
    // blank/broken page built for a role they aren't.
    if (user && user.role_code !== "platform_admin") {
      router.replace("/dashboard");
    }
  }, [user, router]);

  const signOut = () => {
    void logout();
    clearAccessToken();
    clearQueryCache();
    router.replace("/ops/login");
  };

  if (userQuery.isPending) return <PlatformShellSkeleton />;

  if (
    !user &&
    userQuery.error &&
    !(userQuery.error instanceof SessionExpiredError)
  ) {
    // The role check failed (slow server, busy network) -- not an expired
    // session. Nothing of the console is shown, but say why, rather than
    // leaving a skeleton on screen with no way out.
    return (
      <ConsoleUnavailable
        message={
          userQuery.error instanceof Error
            ? userQuery.error.message
            : "Could not reach the server."
        }
        onRetry={() => void userQuery.refetch()}
        onSignOut={signOut}
      />
    );
  }

  if (!user || user.role_code !== "platform_admin") {
    // Mid-redirect (effect above) — there's nothing safe to render here.
    return <PlatformShellSkeleton />;
  }

  return (
    <PlatformShell
      userId={user.id}
      userLabel={[`${user.first_name} ${user.last_name}`.trim(), user.email]
        .filter(Boolean)
        .join(" · ")}
      onSignOut={signOut}
    >
      {children}
    </PlatformShell>
  );
}

export default function PlatformAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthedPlatformLayout>{children}</AuthedPlatformLayout>;
}
