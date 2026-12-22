"use client";

import { useState } from "react";
import Link from "next/link";

import { API_BASE } from "@/core/api/apiBase";
import { AuthSplitLayout } from "../../_components/AuthSplitLayout";
import f from "@/shared/auth/authForm.module.css";

export function ForgotPasswordPageClient() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    // Read the field, not React state — a password manager fills the DOM
    // without firing the events React listens for.
    const email = String(
      new FormData(e.currentTarget).get("email") ?? ""
    ).trim();
    if (!email) {
      setError("Enter the email address you sign in with.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/forgot-password/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        // 429 is the rate limit. Saying so is kinder than a generic failure,
        // because the reader has usually just pressed the button twice.
        setError(
          res.status === 429
            ? "Too many attempts. Wait a minute and try again."
            : (data?.detail ?? "Could not send the link. Please try again.")
        );
        return;
      }

      // The server answers identically whether or not the address is
      // registered, and so does this screen. Confirming that an address exists
      // would tell anyone who asks who works at which hospital.
      setSent(true);
    } catch {
      setError("Could not connect to the server. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      headline={["Back in safely, with a", "link only you receive"]}
    >
      {sent ? (
        <div className={f.form}>
          <h1 className={f.title}>Link sent</h1>
          <p className={f.sub}>
            If that address belongs to a MomCare account, a link to set a new
            password is on its way. It works once and expires in an hour.
          </p>
          <p className={f.sub}>
            Nothing arrived? Check the spam folder, and confirm you used the
            address your hospital invited you with.
          </p>
          <p className={f.foot}>
            <Link href="/login" className={f.link}>
              Back to sign in
            </Link>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className={f.form}>
          <h1 className={f.title}>Forgot your password</h1>
          <p className={f.sub}>
            Enter the address you sign in with and we will send a link to set a
            new one.
          </p>

          <div>
            <label htmlFor="email" className={f.label}>
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@yourhospital.com"
              required
              autoFocus
              className={f.input}
            />
          </div>

          {error && (
            <p role="alert" className={f.error}>
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className={f.cta}>
            {loading ? "Sending…" : "Send reset link"}
          </button>

          <p className={f.foot}>
            Remembered it?{" "}
            <Link href="/login" className={f.link}>
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthSplitLayout>
  );
}
