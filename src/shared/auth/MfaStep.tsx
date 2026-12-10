"use client";

import { useState } from "react";

import type { MfaInput } from "@/core/api/mfa";

/** Classes for one sign-in door, so the step matches the card around it. */
export interface MfaStepTheme {
  heading: string;
  text: string;
  input: string;
  button: string;
  link: string;
  error: string;
}

/**
 * The second sign-in step: the 6-digit code from the authenticator app, or a
 * recovery code. The parent runs the request and owns `busy` and `error`.
 */
export function MfaStep({
  theme,
  busy,
  error,
  onSubmit,
  onBack,
}: {
  theme: MfaStepTheme;
  busy: boolean;
  error: string | null;
  onSubmit: (input: MfaInput) => void;
  onBack: () => void;
}) {
  const [useRecovery, setUseRecovery] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = String(
      new FormData(e.currentTarget).get(useRecovery ? "recovery" : "code") ?? ""
    ).trim();
    if (useRecovery) {
      if (!value) {
        setProblem("Enter one of your recovery codes.");
        return;
      }
      setProblem(null);
      onSubmit({ recoveryCode: value });
      return;
    }
    const digits = value.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(digits)) {
      setProblem("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setProblem(null);
    onSubmit({ code: digits });
  };

  const shown = problem ?? error;

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-md space-y-5">
      <div>
        <h2 className={theme.heading}>Two-step sign-in</h2>
        <p className={theme.text}>
          {useRecovery
            ? "Enter one of the recovery codes you saved when you turned two-step sign-in on. Each one works once."
            : "Enter the 6-digit code from your authenticator app to finish signing in."}
        </p>
      </div>

      {useRecovery ? (
        <label className="block">
          <span className="sr-only">Recovery code</span>
          <input
            maxLength={32}
            key="recovery"
            name="recovery"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            placeholder="xxxx-xxxx-xxxx-xxxx"
            className={theme.input}
          />
        </label>
      ) : (
        <label className="block">
          <span className="sr-only">Authentication code</span>
          <input
            key="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            autoFocus
            placeholder="123456"
            className={theme.input}
          />
        </label>
      )}

      {shown && (
        <p role="alert" className={theme.error}>
          {shown}
        </p>
      )}

      <button type="submit" disabled={busy} className={theme.button}>
        {busy ? "Checking…" : "Verify and sign in"}
      </button>

      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          className={theme.link}
          onClick={() => {
            setUseRecovery((v) => !v);
            setProblem(null);
          }}
        >
          {useRecovery ? "Use the app's code" : "Use a recovery code"}
        </button>
        <button type="button" className={theme.link} onClick={onBack}>
          Back to sign in
        </button>
      </div>
    </form>
  );
}
