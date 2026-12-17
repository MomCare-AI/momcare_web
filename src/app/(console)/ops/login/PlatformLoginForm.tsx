"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";

import { MfaError, type MfaChallenge, type MfaInput } from "@/core/api/mfa";
import {
  completePlatformMfa,
  signInPlatformAdmin,
} from "@/features/platform-admin/services/platformSignIn";
import { MfaStep, type MfaStepTheme } from "@/shared/auth/MfaStep";

const INPUT =
  "w-full pl-11 pr-4 py-3 rounded-xl border border-slate-700 bg-slate-950/60 text-slate-100 placeholder:text-slate-500 hover:border-slate-600 focus:bg-slate-950 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-[border-color,background-color,box-shadow] duration-150";

const MFA_THEME: MfaStepTheme = {
  heading: "text-xl font-semibold text-slate-100 mb-2",
  text: "text-sm text-slate-400",
  input: `${INPUT} pl-4 tracking-widest`,
  button:
    "w-full rounded-xl bg-indigo-500 hover:bg-indigo-400 active:bg-indigo-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 shadow-lg shadow-indigo-950/40 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900",
  link: "text-indigo-300 hover:text-indigo-200 font-medium rounded transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-indigo-300",
  error:
    "rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300",
};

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
    <main className="min-h-screen flex items-center justify-center bg-slate-950 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.14),transparent_60%)] px-4 py-10 antialiased">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-6 px-1">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-300 ring-1 ring-inset ring-indigo-400/20">
            <ShieldCheck size={20} aria-hidden />
          </span>
          <div>
            <div className="text-slate-100 font-semibold leading-tight">
              MomCare
            </div>
            <div className="text-slate-400 text-sm leading-tight">
              Platform console
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.06] bg-slate-900/50 p-6 shadow-2xl shadow-black/40 sm:p-7">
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
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <label className="block">
                <span className="sr-only">Email address</span>
                <div className="relative">
                  <Mail
                    size={17}
                    aria-hidden
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="Email address"
                    className={INPUT}
                  />
                </div>
              </label>

              <label className="block">
                <span className="sr-only">Password</span>
                <div className="relative">
                  <Lock
                    size={17}
                    aria-hidden
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Password"
                    className={`${INPUT} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-200 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                  >
                    {showPassword ? (
                      <EyeOff size={17} aria-hidden />
                    ) : (
                      <Eye size={17} aria-hidden />
                    )}
                  </button>
                </div>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-400 active:bg-indigo-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 shadow-lg shadow-indigo-950/40 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
