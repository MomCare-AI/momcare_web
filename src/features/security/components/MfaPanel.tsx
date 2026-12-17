"use client";

import { useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";

import type { CodeProof } from "../api";
import {
  useConfirmMfa,
  useDisableMfa,
  useMfaStatus,
  useNewRecoveryCodes,
  useStartMfa,
} from "../hooks";
import type { MfaSetup } from "../types";

const fmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

/** The secret in groups of four, which is how an authenticator app shows it. */
const grouped = (secret: string) => secret.replace(/(.{4})/g, "$1 ").trim();

const message = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong.";

function Problem({ text }: { text: string | null }) {
  return text ? (
    <div
      className="mc-alert mc-alert-error"
      role="alert"
      style={{ marginTop: 12 }}
    >
      {text}
    </div>
  ) : null;
}

/** Ten single-use codes, shown once: the only way in if the phone is lost. */
function RecoveryCodes({
  codes,
  onDone,
}: {
  codes: string[];
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <div
        className="mc-alert mc-alert-notice"
        role="status"
        style={{ marginBottom: 12 }}
      >
        Save these recovery codes now. They are shown only once. Each one signs
        you in once if you cannot use your authenticator app.
      </div>
      <ul
        aria-label="Recovery codes"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 8,
          listStyle: "none",
          padding: 0,
          margin: "0 0 14px",
          fontFamily: "ui-monospace, monospace",
          fontSize: 14,
        }}
      >
        {codes.map((c) => (
          <li
            key={c}
            style={{
              padding: "7px 10px",
              border: "1px solid var(--c-border)",
              borderRadius: "var(--r-control)",
              background: "var(--c-surface-subtle)",
              color: "var(--c-ink)",
              fontVariantNumeric: "tabular-nums",
              letterSpacing: "0.04em",
            }}
          >
            {c}
          </li>
        ))}
      </ul>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          type="button"
          className="mc-btn-ghost"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(codes.join("\n"));
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copied" : "Copy codes"}
        </button>
        <button type="button" className="mc-btn" onClick={onDone}>
          I have saved them
        </button>
      </div>
    </div>
  );
}

/** Asks for a code from the app, or a recovery code, for a sensitive change. */
function ProofFields({
  recovery,
  onToggle,
}: {
  recovery: boolean;
  /** Omitted where only the app's code is accepted. */
  onToggle?: () => void;
}) {
  return (
    <>
      <label
        className="mc-label"
        htmlFor={recovery ? "mfa-recovery" : "mfa-code"}
      >
        {recovery ? "Recovery code" : "Code from your authenticator app"}
      </label>
      <input
        id={recovery ? "mfa-recovery" : "mfa-code"}
        name={recovery ? "recovery" : "code"}
        className="mc-input"
        autoComplete={recovery ? "off" : "one-time-code"}
        inputMode={recovery ? undefined : "numeric"}
        maxLength={recovery ? undefined : 7}
        placeholder={recovery ? "xxxx-xxxx-xxxx-xxxx" : "123456"}
      />
      {onToggle && (
        <button
          type="button"
          className="mc-link"
          style={{ marginTop: 6 }}
          onClick={onToggle}
        >
          {recovery ? "Use the app's code" : "Use a recovery code"}
        </button>
      )}
    </>
  );
}

function readProof(form: HTMLFormElement, recovery: boolean): CodeProof | null {
  const data = new FormData(form);
  if (recovery) {
    const value = String(data.get("recovery") ?? "").trim();
    return value ? { recoveryCode: value } : null;
  }
  const digits = String(data.get("code") ?? "").replace(/\s+/g, "");
  return /^\d{6}$/.test(digits) ? { code: digits } : null;
}

/**
 * Turn two-step sign-in (an authenticator app) on or off for the signed-in
 * account. For accounts the server admits: platform admins, hospital admins
 * and NGO admins. The server owns every rule; this only asks and shows.
 */
export function MfaPanel() {
  const status = useMfaStatus();
  const start = useStartMfa();
  const confirm = useConfirmMfa();
  const renew = useNewRecoveryCodes();
  const disable = useDisableMfa();

  const [setup, setSetup] = useState<MfaSetup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [mode, setMode] = useState<"idle" | "codes" | "disable">("idle");
  const [recovery, setRecovery] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const s = status.data;
  const busy =
    start.isPending ||
    confirm.isPending ||
    renew.isPending ||
    disable.isPending;

  const begin = async () => {
    setProblem(null);
    try {
      setSetup(await start.mutateAsync());
    } catch (e) {
      setProblem(message(e));
    }
  };

  const finish = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(
      new FormData(e.currentTarget).get("password") ?? ""
    );
    const proof = readProof(e.currentTarget, false);
    if (!proof || !("code" in proof)) {
      setProblem("Enter the 6-digit code from your authenticator app.");
      return;
    }
    if (!password) {
      setProblem("Enter your password.");
      return;
    }
    setProblem(null);
    try {
      const out = await confirm.mutateAsync({ code: proof.code, password });
      setSetup(null);
      setCodes(out.recovery_codes);
    } catch (err) {
      setProblem(message(err));
    }
  };

  const newCodes = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const proof = readProof(e.currentTarget, false);
    if (!proof || !("code" in proof)) {
      setProblem("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setProblem(null);
    try {
      const out = await renew.mutateAsync(proof.code);
      setCodes(out.recovery_codes);
      setMode("idle");
    } catch (err) {
      setProblem(message(err));
    }
  };

  const turnOff = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const password = String(new FormData(form).get("password") ?? "");
    const proof = readProof(form, recovery);
    if (!password) {
      setProblem("Enter your password.");
      return;
    }
    if (!proof) {
      setProblem(
        recovery
          ? "Enter one of your recovery codes."
          : "Enter the 6-digit code from your authenticator app."
      );
      return;
    }
    setProblem(null);
    try {
      await disable.mutateAsync({ password, proof });
      setMode("idle");
      setRecovery(false);
    } catch (err) {
      setProblem(message(err));
    }
  };

  return (
    <Card style={{ marginBottom: 16 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Two-step sign-in</h2>
          <p className="mc-card-sub">
            After your password, sign in with a 6-digit code from an
            authenticator app on your phone.
          </p>
        </div>
        {s && (
          <span
            className={
              s.enabled
                ? "mc-badge mc-badge-stable"
                : "mc-badge mc-badge-neutral"
            }
          >
            {s.enabled ? "On" : "Off"}
          </span>
        )}
      </CardHeader>
      <CardBody>
        {status.isPending ? (
          <Skeleton className="h-16 w-full" aria-hidden />
        ) : status.isError || !s ? (
          <div className="mc-alert mc-alert-error" role="alert">
            {message(status.error)}
          </div>
        ) : codes ? (
          <RecoveryCodes codes={codes} onDone={() => setCodes(null)} />
        ) : setup ? (
          <form onSubmit={finish} noValidate>
            <p style={{ marginTop: 0 }}>
              1. In your authenticator app, add an account using this key (or
              open it directly from this device).
            </p>
            <p
              aria-label="Setup key"
              style={{
                fontFamily: "ui-monospace, monospace",
                fontSize: 16,
                letterSpacing: 1,
                wordBreak: "break-all",
                padding: "10px 12px",
                border: "1px solid var(--c-border)",
                borderRadius: "var(--r-control)",
                background: "var(--c-surface-subtle)",
                color: "var(--c-ink)",
              }}
            >
              {grouped(setup.secret)}
            </p>
            <p className="mc-hint" style={{ marginTop: 0 }}>
              {setup.issuer} · {setup.account_name} · {setup.digits} digits,
              every {setup.period} seconds. This key is shown only now.
            </p>
            <a className="mc-link" href={setup.provisioning_uri}>
              Open in authenticator app
            </a>
            <p style={{ marginTop: 16 }}>
              2. Enter the 6-digit code the app shows to turn it on.
            </p>
            <label className="mc-label" htmlFor="mfa-confirm">
              Code from your authenticator app
            </label>
            <input
              id="mfa-confirm"
              name="code"
              className="mc-input"
              style={{ maxWidth: 200 }}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              placeholder="123456"
              autoFocus
            />
            <label
              className="mc-label"
              htmlFor="mfa-confirm-password"
              style={{ marginTop: 12 }}
            >
              Your password
            </label>
            <input
              id="mfa-confirm-password"
              name="password"
              type="password"
              className="mc-input"
              style={{ maxWidth: 320 }}
              autoComplete="current-password"
            />
            <Problem text={problem} />
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button type="submit" className="mc-btn" disabled={busy}>
                {confirm.isPending ? "Checking…" : "Turn on"}
              </button>
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => {
                  setSetup(null);
                  setProblem(null);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : !s.enabled ? (
          <>
            {s.required && (
              <div
                className="mc-alert mc-alert-notice"
                role="status"
                style={{ marginBottom: 12 }}
              >
                Two-step sign-in is required for your account. Turn it on to
                keep using the console.
              </div>
            )}
            <p style={{ marginTop: 0 }}>
              It is off. Anyone with your password can sign in. Turning it on
              signs you out of your other devices.
            </p>
            <button
              type="button"
              className="mc-btn"
              disabled={busy}
              onClick={begin}
            >
              {start.isPending ? "Preparing…" : "Turn on two-step sign-in"}
            </button>
            <Problem text={problem} />
          </>
        ) : mode === "codes" ? (
          <form onSubmit={newCodes} noValidate>
            <p style={{ marginTop: 0 }}>
              New recovery codes replace the old ones, which stop working.
            </p>
            <ProofFields recovery={false} />
            <Problem text={problem} />
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button type="submit" className="mc-btn" disabled={busy}>
                {renew.isPending ? "Working…" : "Get new codes"}
              </button>
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => {
                  setMode("idle");
                  setProblem(null);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : mode === "disable" ? (
          <form onSubmit={turnOff} noValidate>
            <p style={{ marginTop: 0 }}>
              Turning it off signs you out of your other devices. Confirm with
              your password and a code.
            </p>
            <label className="mc-label" htmlFor="mfa-password">
              Password
            </label>
            <input
              id="mfa-password"
              name="password"
              type="password"
              className="mc-input"
              autoComplete="current-password"
              style={{ marginBottom: 12 }}
            />
            <ProofFields
              recovery={recovery}
              onToggle={() => setRecovery((v) => !v)}
            />
            <Problem text={problem} />
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button
                type="submit"
                className="mc-btn mc-btn-danger"
                disabled={busy}
              >
                {disable.isPending ? "Working…" : "Turn off"}
              </button>
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => {
                  setMode("idle");
                  setRecovery(false);
                  setProblem(null);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <p style={{ marginTop: 0 }}>
              On since {fmt(s.confirmed_at) || "—"}. Recovery codes left:{" "}
              <strong>{s.recovery_codes_remaining}</strong>
              {s.recovery_codes_remaining <= 2 && (
                <> — get new ones before you run out.</>
              )}
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => {
                  setMode("codes");
                  setProblem(null);
                }}
              >
                Get new recovery codes
              </button>
              {s.required ? (
                <span className="mc-hint" style={{ margin: 0 }}>
                  Required for your account, so it cannot be turned off.
                </span>
              ) : (
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-danger"
                  onClick={() => {
                    setMode("disable");
                    setProblem(null);
                  }}
                >
                  Turn off
                </button>
              )}
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}
