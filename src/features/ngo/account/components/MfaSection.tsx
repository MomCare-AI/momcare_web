"use client";

import { useState } from "react";

import {
  useConfirmMfa,
  useDisableMfa,
  useMfaStatus,
  useNewRecoveryCodes,
  useStartMfa,
} from "@/features/security/hooks";
import {
  NEED_APP_CODE,
  NEED_PASSWORD,
  NEED_RECOVERY_CODE,
  appCode,
  confirmedOn,
  groupedSecret,
  messageOf,
  proofFrom,
  runningLow,
} from "@/features/security/mfaWords";
import type { MfaSetup } from "@/features/security/types";

import {
  ErrorNote,
  InfoNote,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmallDanger,
  field,
} from "../../components/ui";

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
      <InfoNote>
        Save these recovery codes now. They are shown only once. Each one signs
        you in once if you cannot use your authenticator app.
      </InfoNote>
      <ul
        aria-label="Recovery codes"
        className="mt-3 grid grid-cols-1 gap-2 font-mono text-sm sm:grid-cols-2"
      >
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className={btnGhost}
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
        <button type="button" className={btnPrimary} onClick={onDone}>
          I have saved them
        </button>
      </div>
    </div>
  );
}

/**
 * Turn two-step sign-in (an authenticator app) on or off for the signed-in NGO administrator. The server owns
 * every rule (who may, whether it is required); this only asks and shows.
 */
export function MfaSection() {
  const status = useMfaStatus();
  const start = useStartMfa();
  const confirm = useConfirmMfa();
  const renew = useNewRecoveryCodes();
  const disable = useDisableMfa();

  const [setup, setSetup] = useState<MfaSetup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [mode, setMode] = useState<"idle" | "codes" | "disable">("idle");
  const [useRecovery, setUseRecovery] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");

  const s = status.data;
  const busy =
    start.isPending ||
    confirm.isPending ||
    renew.isPending ||
    disable.isPending;

  const reset = () => {
    setMode("idle");
    setSetup(null);
    setUseRecovery(false);
    setProblem(null);
    setTyped("");
    setPassword("");
  };

  const begin = async () => {
    setProblem(null);
    try {
      setSetup(await start.mutateAsync());
    } catch (e) {
      setProblem(messageOf(e));
    }
  };

  const finish = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = appCode(typed);
    if (!code) return setProblem(NEED_APP_CODE);
    if (!password) return setProblem(NEED_PASSWORD);
    setProblem(null);
    try {
      const out = await confirm.mutateAsync({ code, password });
      reset();
      setCodes(out.recovery_codes);
    } catch (err) {
      setProblem(messageOf(err));
    }
  };

  const newCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = appCode(typed);
    if (!code) return setProblem(NEED_APP_CODE);
    setProblem(null);
    try {
      const out = await renew.mutateAsync(code);
      reset();
      setCodes(out.recovery_codes);
    } catch (err) {
      setProblem(messageOf(err));
    }
  };

  const turnOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return setProblem(NEED_PASSWORD);
    const proof = proofFrom(typed, useRecovery);
    if (!proof)
      return setProblem(useRecovery ? NEED_RECOVERY_CODE : NEED_APP_CODE);
    setProblem(null);
    try {
      await disable.mutateAsync({ password, proof });
      reset();
    } catch (err) {
      setProblem(messageOf(err));
    }
  };

  const codeField = (id: string, label: string, recovery: boolean) => (
    <>
      <label
        htmlFor={id}
        className="mb-1 mt-3 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>
      <input
        id={id}
        className={`${field} max-w-xs`}
        value={typed}
        autoComplete={recovery ? "off" : "one-time-code"}
        inputMode={recovery ? undefined : "numeric"}
        maxLength={recovery ? undefined : 7}
        placeholder={recovery ? "xxxx-xxxx-xxxx-xxxx" : "123456"}
        onChange={(e) => setTyped(e.target.value)}
      />
    </>
  );

  return (
    <Panel title="Two-step sign-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          After your password, sign in with a 6-digit code from an authenticator
          app on your phone.
        </p>
        {s && (
          <Pill tone={s.enabled ? "green" : "slate"}>
            {s.enabled ? "On" : "Off"}
          </Pill>
        )}
      </div>

      <div className="mt-4">
        {status.isPending ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : status.isError || !s ? (
          <ErrorNote error={status.error} />
        ) : codes ? (
          <RecoveryCodes codes={codes} onDone={() => setCodes(null)} />
        ) : setup ? (
          <form onSubmit={finish} noValidate>
            <p className="text-sm text-slate-700">
              1. In your authenticator app, add an account using this key (or
              open it directly from this device).
            </p>
            <p
              aria-label="Setup key"
              className="mt-2 break-all font-mono text-base tracking-wide text-slate-900"
            >
              {groupedSecret(setup.secret)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {setup.issuer} · {setup.account_name} · {setup.digits} digits,
              every {setup.period} seconds. This key is shown only now.
            </p>
            <a
              className="mt-1 inline-block text-sm font-medium text-teal-700 underline"
              href={setup.provisioning_uri}
            >
              Open in authenticator app
            </a>
            <p className="mt-4 text-sm text-slate-700">
              2. Enter the 6-digit code the app shows to turn it on.
            </p>
            {codeField(
              "ngo-mfa-confirm",
              "Code from your authenticator app",
              false
            )}
            <label
              htmlFor="ngo-mfa-confirm-password"
              className="mb-1 mt-3 block text-sm font-medium text-slate-700"
            >
              Your password
            </label>
            <input
              id="ngo-mfa-confirm-password"
              type="password"
              className={`${field} max-w-xs`}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {problem && <ErrorNote error={new Error(problem)} />}
            <div className="mt-4 flex gap-3">
              <button type="submit" className={btnPrimary} disabled={busy}>
                {confirm.isPending ? "Checking…" : "Turn on"}
              </button>
              <button type="button" className={btnGhost} onClick={reset}>
                Cancel
              </button>
            </div>
          </form>
        ) : !s.enabled ? (
          <>
            {s.required && (
              <InfoNote>
                Two-step sign-in is required for your account. Turn it on to
                keep using the portal.
              </InfoNote>
            )}
            <p className="mt-3 text-sm text-slate-700">
              It is off. Anyone with your password can sign in. Turning it on
              signs you out of your other devices.
            </p>
            <button
              type="button"
              className={`${btnPrimary} mt-3`}
              disabled={busy}
              onClick={begin}
            >
              {start.isPending ? "Preparing…" : "Turn on two-step sign-in"}
            </button>
            {problem && <ErrorNote error={new Error(problem)} />}
          </>
        ) : mode === "codes" ? (
          <form onSubmit={newCodes} noValidate>
            <p className="text-sm text-slate-700">
              New recovery codes replace the old ones, which stop working.
            </p>
            {codeField(
              "ngo-mfa-code",
              "Code from your authenticator app",
              false
            )}
            {problem && <ErrorNote error={new Error(problem)} />}
            <div className="mt-4 flex gap-3">
              <button type="submit" className={btnPrimary} disabled={busy}>
                {renew.isPending ? "Working…" : "Get new codes"}
              </button>
              <button type="button" className={btnGhost} onClick={reset}>
                Cancel
              </button>
            </div>
          </form>
        ) : mode === "disable" ? (
          <form onSubmit={turnOff} noValidate>
            <p className="text-sm text-slate-700">
              Turning it off signs you out of your other devices. Confirm with
              your password and a code.
            </p>
            <label
              htmlFor="ngo-mfa-password"
              className="mb-1 mt-3 block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <input
              id="ngo-mfa-password"
              type="password"
              className={`${field} max-w-xs`}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {codeField(
              useRecovery ? "ngo-mfa-recovery" : "ngo-mfa-code",
              useRecovery
                ? "Recovery code"
                : "Code from your authenticator app",
              useRecovery
            )}
            <button
              type="button"
              className="mt-2 text-sm font-medium text-teal-700 underline"
              onClick={() => {
                setUseRecovery((v) => !v);
                setTyped("");
              }}
            >
              {useRecovery ? "Use the app's code" : "Use a recovery code"}
            </button>
            {problem && <ErrorNote error={new Error(problem)} />}
            <div className="mt-4 flex gap-3">
              <button type="submit" className={btnSmallDanger} disabled={busy}>
                {disable.isPending ? "Working…" : "Turn off"}
              </button>
              <button type="button" className={btnGhost} onClick={reset}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <p className="text-sm text-slate-700">
              On since {confirmedOn(s.confirmed_at) || "—"}. Recovery codes
              left: <strong>{s.recovery_codes_remaining}</strong>
              {runningLow(s.recovery_codes_remaining) && (
                <> — get new ones before you run out.</>
              )}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  reset();
                  setMode("codes");
                }}
              >
                Get new recovery codes
              </button>
              {s.required ? (
                <span className="text-xs text-slate-500">
                  Required for your account, so it cannot be turned off.
                </span>
              ) : (
                <button
                  type="button"
                  className={btnSmallDanger}
                  onClick={() => {
                    reset();
                    setMode("disable");
                  }}
                >
                  Turn off
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}
