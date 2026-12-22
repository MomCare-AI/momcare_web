"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";

import { MfaError, type MfaChallenge, type MfaInput } from "@/core/api/mfa";
import {
  completePlatformMfa,
  signInPlatformAdmin,
} from "@/features/platform-admin/services/platformSignIn";
import { AuthStage } from "@/shared/auth/AuthStage";
import f from "@/shared/auth/authForm.module.css";
import { MfaStep, type MfaStepTheme } from "@/shared/auth/MfaStep";

const MFA_THEME: MfaStepTheme = {
  heading: f.title,
  text: f.sub,
  input: f.input,
  button: f.cta,
  link: f.link,
  error: f.error,
};

/** The MomCare team's own door: the same stage as the hospital sign-in, without the portal switch. */
export function PlatformLoginForm() {
  const router = useRouter();
  const [challenge, setChallenge] = useState<MfaChallenge | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    // Read the fields directly so a password manager's autofill is seen.
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const out = await signInPlatformAdmin(email, password);
      if (out.status === "mfa_required") setChallenge(out.challenge);
      else router.push("/platform");
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Could not connect to the server."
          : err instanceof Error
            ? err.message
            : "Invalid email or password."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCode = async (input: MfaInput) => {
    if (!challenge) return;
    setError(null);
    setLoading(true);
    try {
      await completePlatformMfa(challenge, input);
      router.push("/platform");
    } catch (err) {
      // A spent or expired token means the password step starts again.
      if (err instanceof MfaError && err.restart) setChallenge(null);
      setError(err instanceof Error ? err.message : "That code is not valid.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthStage headline={["The MomCare console,", "for our own team"]}>
      {challenge ? (
        <MfaStep
          theme={MFA_THEME}
          busy={loading}
          error={error}
          onSubmit={handleCode}
          onBack={() => {
            setChallenge(null);
            setError(null);
          }}
        />
      ) : (
        <form onSubmit={handleSubmit} noValidate className={f.form}>
          <div>
            <h1 className={f.title}>Console sign-in</h1>
            <p className={f.sub}>
              For the MomCare team. Hospital staff sign in on the hospital page.
            </p>
          </div>

          <div>
            <label htmlFor="ops-email" className={f.label}>
              Email address
            </label>
            <div className={f.field}>
              <Mail
                size={19}
                strokeWidth={1.8}
                className={f.icon}
                aria-hidden
              />
              <input
                id="ops-email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="Your MomCare email"
                className={f.input}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ops-password" className={f.label}>
              Password
            </label>
            <div className={f.field}>
              <Lock
                size={19}
                strokeWidth={1.8}
                className={f.icon}
                aria-hidden
              />
              <input
                id="ops-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                className={`${f.input} ${f.hasReveal}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className={f.reveal}
              >
                {showPassword ? (
                  <EyeOff size={19} strokeWidth={1.8} aria-hidden />
                ) : (
                  <Eye size={19} strokeWidth={1.8} aria-hidden />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className={f.error}>
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className={f.cta}>
            {loading ? "Signing in…" : "Sign in"}
          </button>

          <p className={f.quiet}>
            <ShieldCheck size={14} strokeWidth={2} aria-hidden />
            Only platform administrator accounts can sign in here
          </p>
        </form>
      )}
    </AuthStage>
  );
}
