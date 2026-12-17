"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  NgoResetError,
  resetNgoPassword,
  verifyNgoResetToken,
} from "@/features/ngo/services/ngoPasswordReset";
import { checkPassword } from "@/shared/lib/validation";
import { AuthSplitLayout } from "../../../../../_components/AuthSplitLayout";
import styles from "../../../../../login/login.module.css";

/**
 * The page an NGO reset link opens. Mirrors the hospital reset page: the link
 * is checked as soon as the page loads, so a dead link is caught before
 * anyone types a new password, and the uid and token are never shown.
 */
export function NgoResetPasswordClient({
  uid,
  token,
}: {
  uid: string;
  token: string;
}) {
  const [checking, setChecking] = useState(true);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dead, setDead] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    verifyNgoResetToken(uid, token)
      .catch((err) => {
        if (cancelled) return;
        setDead(
          err instanceof NgoResetError
            ? err.message
            : "This link is no longer valid."
        );
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [uid, token]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    if (!password) {
      setError("Choose a new password.");
      return;
    }
    // The same rule as the hospital reset and the server (8+ characters, an uppercase
    // letter, a number), said before sending rather than after (validation audit, 10 Dec 2026).
    const weak = checkPassword(password, "Password");
    if (weak) {
      setError(weak);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      await resetNgoPassword(uid, token, password);
      setDone(true);
    } catch (err) {
      if (err instanceof NgoResetError && err.kind === "dead_link") {
        // A used or expired link cannot be retried, so the form is replaced.
        setDead(err.message);
      } else {
        setError(
          err instanceof NgoResetError
            ? err.message
            : "Could not set your password. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      variant="ngo"
      headline={
        <>
          A new key, <span className="text-teal-200">only yours</span>.
        </>
      }
      pillars={[
        { k: "Signed out", v: "Everywhere else" },
        { k: "Single use", v: "This link ends here" },
        { k: "Eight or more", v: "Characters, not a word" },
      ]}
    >
      {checking ? (
        <div className={styles.form}>
          <span className={styles.eyebrow}>Your NGO password</span>
          <h1 className={styles.heading}>Checking your link…</h1>
        </div>
      ) : done ? (
        <div className={styles.form}>
          <span className={styles.eyebrow}>All set</span>
          <h1 className={styles.heading}>Password set</h1>
          <p className={styles.sub}>
            You can sign in with it now. If this account was signed in on any
            other device, that device has been signed out.
          </p>
          <p className={styles.footer}>
            <Link href="/login?portal=ngo" className={styles.link}>
              Go to sign in
            </Link>
          </p>
        </div>
      ) : dead ? (
        <div className={styles.form}>
          <span className={styles.eyebrow}>Link no longer valid</span>
          <h1 className={styles.heading}>This link has expired</h1>
          <p className={styles.sub}>{dead}</p>
          <p className={styles.sub}>
            Links in our emails work once and expire after a while. Requesting a
            new one takes a moment.
          </p>
          <p className={styles.footer}>
            <Link href="/forgot-password/ngo" className={styles.link}>
              Request a new link
            </Link>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <span className={styles.eyebrow}>Your NGO password</span>
          {/* This page also opens the NGO admin's invitation, a brand-new
              account: it read "NGO account recovery / Set a new password"
              and promised a one-hour link the invitation gives 72 hours
              (local e2e, 17 Dec). */}
          <h1 className={styles.heading}>Choose your password</h1>
          <p className={styles.sub}>
            Choose something you have not used elsewhere. If this account is
            signed in on any other device, setting it signs that device out.
          </p>

          <div className={styles.field2}>
            <label htmlFor="password" className={styles.label}>
              New password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="8+ characters, a capital and a number"
              required
              autoFocus
              className={styles.input}
            />
          </div>

          <div className={styles.field2}>
            <label htmlFor="confirm" className={styles.label}>
              Confirm password
            </label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              required
              className={styles.input}
            />
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <button type="submit" disabled={submitting} className={styles.button}>
            {submitting ? "Setting…" : "Set password"}
          </button>

          <p className={styles.footer}>
            <Link href="/login?portal=ngo" className={styles.link}>
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthSplitLayout>
  );
}
