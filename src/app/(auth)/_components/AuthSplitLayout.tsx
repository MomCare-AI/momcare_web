import { AuthStage } from "@/shared/auth/AuthStage";

/**
 * The page behind the account-recovery screens: the same one as sign-in.
 * `variant="ngo"` puts the NGO's stations on the line.
 */
export function AuthSplitLayout({
  variant = "hospital",
  headline,
  children,
}: {
  variant?: "hospital" | "ngo";
  headline: [string, string];
  children: React.ReactNode;
}) {
  return (
    <AuthStage theme={variant} headline={headline}>
      <div>{children}</div>
    </AuthStage>
  );
}
