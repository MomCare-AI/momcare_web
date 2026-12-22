"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";

import { MfaError, type MfaChallenge, type MfaInput } from "@/core/api/mfa";
import { MfaStep, type MfaStepTheme } from "@/shared/auth/MfaStep";
import f from "@/shared/auth/authForm.module.css";

import { NgoAuthError, completeNgoMfa, signInNgo } from "../services/ngoAuth";

const REMEMBERED_KEY = "momcare_ngo_remembered_email";
const MFA_THEME: MfaStepTheme = {
  heading: f.title,
  text: f.sub,
  input: f.input,
  button: f.cta,
  link: f.link,
  error: f.error,
};

/** The NGO side of the login card. Signs in through the platform login. */
export function NgoLoginForm() {
  const router = useRouter();
  const [challenge, setChallenge] = useState<MfaChallenge | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const rememberRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBERED_KEY);
      if (saved && emailRef.current) {
        emailRef.current.value = saved;
        if (rememberRef.current) rememberRef.current.checked = true;
      }
    } catch {
      /* storage unavailable — nothing to restore */
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!email || !password) {
      setError("Enter your business email and password.");
      return;
    }
    try {
      if (form.get("remember")) localStorage.setItem(REMEMBERED_KEY, email);
      else localStorage.removeItem(REMEMBERED_KEY);
    } catch {
      /* ignore */
    }
    setLoading(true);
    try {
      const out = await signInNgo(email, password);
      if (out.status === "mfa_required") {
        setChallenge(out.challenge);
        setLoading(false);
        return;
      }
      router.push("/ngo/dashboard");
    } catch (err) {
      setError(
        err instanceof NgoAuthError ? err.message : "Could not sign in."
      );
      setLoading(false);
    }
  };

  const handleCode = async (input: MfaInput) => {
    if (!challenge) return;
    setError(null);
    setLoading(true);
    try {
      await completeNgoMfa(challenge, input);
      router.push("/ngo/dashboard");
    } catch (err) {
      // A spent or expired token means the password step starts again.
      if (err instanceof MfaError && err.restart) setChallenge(null);
      setError(err instanceof Error ? err.message : "That code is not valid.");
      setLoading(false);
    }
  };

  if (challenge) {
    return (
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
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={f.form}>
      <div>
        <h2 className={f.title}>Welcome back</h2>
        <p className={f.sub}>For authorized staff of registered NGOs.</p>
      </div>

      <div>
        <label htmlFor="ngo-email" className={f.label}>
          Business email
        </label>
        <div className={f.field}>
          <Mail size={19} strokeWidth={1.8} className={f.icon} aria-hidden />
          <input
            ref={emailRef}
            id="ngo-email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@yourngo.org"
            required
            className={f.input}
          />
        </div>
      </div>

      <div>
        <label htmlFor="ngo-password" className={f.label}>
          Password
        </label>
        <div className={f.field}>
          <Lock size={19} strokeWidth={1.8} className={f.icon} aria-hidden />
          <input
            id="ngo-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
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

      <div className={f.row}>
        <label className={f.check}>
          <input ref={rememberRef} name="remember" type="checkbox" />
          Remember me
        </label>
        <Link href="/forgot-password/ngo" className={f.link}>
          Forgot password?
        </Link>
      </div>

      {error && (
        <p role="alert" className={f.error}>
          {error}
        </p>
      )}

      <button type="submit" disabled={loading} className={f.cta}>
        {loading ? "Signing in…" : "Sign in"}
      </button>

      <p className={f.foot}>
        New to MomCare?{" "}
        <Link href="/register/ngo" className={f.link}>
          Register your NGO
        </Link>
      </p>
    </form>
  );
}
