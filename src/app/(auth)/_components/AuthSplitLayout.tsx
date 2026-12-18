import type { CSSProperties } from "react";

import { AuthStage, type AuthPillar } from "@/shared/auth/AuthStage";

/** The colours login.module.css's form classes read; the old page wrapper
 *  used to define them. */
function formVars(ngo: boolean): CSSProperties {
  return {
    "--ink": "#0f172a",
    "--slate": "#64748b",
    "--pulse": ngo ? "#0d9488" : "#2563eb",
    "--pulse-dark": ngo ? "#0f766e" : "#1d4ed8",
    "--pulse-halo": ngo ? "rgba(13,148,136,0.18)" : "rgba(37,99,235,0.16)",
    "--rule-light": "#e2e8f0",
    "--rule-strong": "#cbd5e1",
    "--bone": "#f8fafc",
    "--ease": "cubic-bezier(0.22, 1, 0.36, 1)",
  } as CSSProperties;
}

/**
 * The shell shared by the account-recovery screens: the animated brand panel
 * on the left and the form on the right. `variant="ngo"` swaps the blue
 * accent for the NGO portal's teal; everything else is identical.
 */
export function AuthSplitLayout({
  variant = "hospital",
  headline,
  pillars,
  children,
}: {
  variant?: "hospital" | "ngo";
  headline: React.ReactNode;
  pillars: AuthPillar[];
  children: React.ReactNode;
}) {
  return (
    <AuthStage theme={variant} headline={headline} pillars={pillars}>
      <div
        className="mx-auto w-full max-w-md"
        style={formVars(variant === "ngo")}
      >
        {children}
      </div>
    </AuthStage>
  );
}
