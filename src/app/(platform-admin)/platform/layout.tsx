"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import {
  clearAccessToken,
  logout,
  SessionExpiredError,
} from "@/core/api/authFetch";
import { clearQueryCache } from "@/core/query/queryClient";
import { PlatformShellSkeleton } from "@/features/platform-admin/components/PlatformSkeletons";
import { PlatformShell } from "@/features/platform-admin/components/PlatformShell";
import { useCurrentUser } from "@/features/portal/hooks/usePortalData";
import "../../portal.css";

/**
 * The platform-admin shell — deliberately separate from the hospital
 * portal's `(portal)/dashboard/layout.tsx`, which fetches `/api/organization
 * /me/` unconditionally and would hang on "Loading your hospital…" forever
 * for a platform_admin (`User.organization` is null for this role — see
 * backend CLAUDE.md's Roles section). Its own sidebar and
 * navigation (see PlatformShell), no org fetch, no hospital-scoped nav. Reuses `portal.css`'s generic design tokens
 * (`.mc-card`, `.mc-btn`, `.mc-input`...) via the same `.mc-portal` wrapper
 * that defines them, without any of that layout's sidebar/shell markup.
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

  if (userQuery.isPending) {
    return (
      <div className="mc-portal mc-platform">
        <PlatformShellSkeleton />
      </div>
    );
  }

  if (
    !user &&
    userQuery.error &&
    !(userQuery.error instanceof SessionExpiredError)
  ) {
    // The role check failed (slow server, busy network) -- not an expired
    // session. Nothing of the console is shown, but say why, rather than
    // leaving a skeleton on screen with no way out.
    return (
      <div className="mc-portal mc-platform">
        <div className="mc-loading">
          <div style={{ textAlign: "center", maxWidth: 380 }}>
            <p className="mc-alert mc-alert-error" role="alert">
              {userQuery.error instanceof Error
                ? userQuery.error.message
                : "Could not reach the server."}
            </p>
            <button onClick={() => void userQuery.refetch()} className="mc-btn">
              Try again
            </button>{" "}
            <button onClick={signOut} className="mc-btn-ghost">
              Back to sign in
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user || user.role_code !== "platform_admin") {
    // Mid-redirect (effect above) — there's nothing safe to render here.
    return (
      <div className="mc-portal mc-platform">
        <PlatformShellSkeleton />
      </div>
    );
  }

  return (
    <div className="mc-portal mc-platform">
      <PlatformShell
        userLabel={[`${user.first_name} ${user.last_name}`.trim(), user.email]
          .filter(Boolean)
          .join(" · ")}
        onSignOut={signOut}
      >
        {children}
      </PlatformShell>
    </div>
  );
}

export default function PlatformAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthedPlatformLayout>{children}</AuthedPlatformLayout>;
}
