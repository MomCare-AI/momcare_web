"use client";

import { useState } from "react";
import Link from "next/link";

import {
  NgoResetError,
  requestNgoPasswordReset,
} from "@/features/ngo/services/ngoPasswordReset";
import { AuthSplitLayout } from "../../../_components/AuthSplitLayout";
import f from "@/shared/auth/authForm.module.css";

export function NgoForgotPasswordClient() {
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
      setError("Enter the business email you sign in with.");
      return;
    }

    setLoading(true);
    try {
      await requestNgoPasswordReset(email);
      // The screen reads the same whether or not the address has an account,
      // so it cannot be used to find out which NGOs use MomCare.
      setSent(true);
    } catch (err) {
      setError(
        err instanceof NgoResetError
          ? err.message
          : "Could not send the link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      variant="ngo"
      headline={["Back in safely, with a", "link only you receive"]}
    >
      {sent ? (
        <div className={f.form}>
          <h1 className={f.title}>Link sent</h1>
          <p className={f.sub}>
            If that address belongs to a MomCare NGO account, a link to set a
            new password is on its way. It works once and expires in an hour.
          </p>
          <p className={f.sub}>
            Nothing arrived? Check the spam folder, and confirm you used the
            business email your organization was verified with.
          </p>
          <p className={f.foot}>
            <Link href="/login?portal=ngo" className={f.link}>
              Back to sign in
            </Link>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className={f.form}>
          <h1 className={f.title}>Forgot your password</h1>
          <p className={f.sub}>
            Enter the business email you sign in with and we will send a link to
            set a new password.
          </p>

          <div>
            <label htmlFor="email" className={f.label}>
              Business email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="ngo@example.org"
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
            <Link href="/login?portal=ngo" className={f.link}>
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthSplitLayout>
  );
}
