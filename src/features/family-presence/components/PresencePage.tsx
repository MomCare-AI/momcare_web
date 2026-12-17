"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { CheckCircle2, Loader2 } from "lucide-react";

import { confirmPresence, lookAtLink } from "../api";
import type { DeadState, PresenceConfirmed, PresenceLook } from "../types";
import {
  DEAD_FALLBACK,
  DEAD_TITLE,
  URGENT_HELP,
  askText,
  greeting,
  hospitalLine,
  recordedAtText,
} from "../words";

type View =
  | { step: "looking" }
  | { step: "ask"; look: PresenceLook; busy: boolean; problem: string | null }
  | { step: "done"; confirmed: PresenceConfirmed }
  | { step: "dead"; state: DeadState; message: string }
  | { step: "retry"; message: string };

/**
 * The page a family member reaches from the "she may need you" email. No sign-in, no account.
 *
 * The link is a one-time credential: it is read from the address, sent to the server, and never shown.
 * Looking never uses it (mail scanners open links on their own); only the button does, once.
 * Nothing about her health is on this page: her first name, the hospital's name, one question.
 */
export function PresencePage({ token }: { token: string }) {
  const [view, setView] = useState<View>(
    token
      ? { step: "looking" }
      : { step: "dead", state: "invalid", message: DEAD_FALLBACK.invalid }
  );

  const look = useCallback(async () => {
    setView({ step: "looking" });
    const answer = await lookAtLink(token);
    if (answer.kind === "ok")
      setView({ step: "ask", look: answer.data, busy: false, problem: null });
    else if (answer.kind === "dead")
      setView({ step: "dead", state: answer.state, message: answer.message });
    else setView({ step: "retry", message: answer.message });
  }, [token]);

  useEffect(() => {
    if (!token) return;
    // The look is a request to the server; the state it sets is what the answer is, not a cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void look();
  }, [token, look]);

  async function confirm() {
    if (view.step !== "ask" || view.busy) return;
    const current = view.look;
    setView({ step: "ask", look: current, busy: true, problem: null });
    const answer = await confirmPresence(token);
    if (answer.kind === "ok") setView({ step: "done", confirmed: answer.data });
    else if (answer.kind === "dead")
      setView({ step: "dead", state: answer.state, message: answer.message });
    else
      setView({
        step: "ask",
        look: current,
        busy: false,
        problem: answer.message,
      });
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4 py-10 antialiased">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.16)] sm:p-8">
        <Image
          src="/avatars/logo.png"
          alt="MomCare"
          width={256}
          height={171}
          className="mx-auto mb-6 h-auto w-28"
          priority
        />
        <Body view={view} onConfirm={confirm} onRetry={look} />
      </div>
    </main>
  );
}

function Body({
  view,
  onConfirm,
  onRetry,
}: {
  view: View;
  onConfirm: () => void;
  onRetry: () => void;
}) {
  if (view.step === "looking")
    return (
      <p
        role="status"
        className="flex items-center justify-center gap-2 text-center text-sm text-slate-600"
      >
        <Loader2
          aria-hidden="true"
          className="h-4 w-4 animate-spin text-slate-500 motion-reduce:animate-none"
        />
        Checking your link…
      </p>
    );

  if (view.step === "retry")
    return (
      <div className="space-y-4 text-center">
        <p role="alert" className="text-sm text-red-700">
          {view.message}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-[background-color,box-shadow] duration-150 ease-out hover:bg-blue-800 active:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Try again
        </button>
      </div>
    );

  if (view.step === "dead")
    return (
      <div className="space-y-3 text-center">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          {DEAD_TITLE[view.state]}
        </h1>
        <p className="text-sm text-slate-700">{view.message}</p>
        {view.state !== "used" && (
          <p className="text-sm text-slate-600">{URGENT_HELP}</p>
        )}
      </div>
    );

  if (view.step === "done") {
    const at = recordedAtText(view.confirmed.confirmed_at);
    return (
      <div className="space-y-3 text-center">
        <CheckCircle2
          aria-hidden="true"
          className="mx-auto h-10 w-10 text-emerald-600"
          strokeWidth={1.75}
        />
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Thank you
        </h1>
        <p className="text-sm text-slate-700">
          {view.confirmed.detail?.trim() ||
            "Her care team can see that you are with her."}
        </p>
        {at && <p className="text-xs text-slate-500 tabular-nums">{at}</p>}
        <p className="text-sm text-slate-600">{URGENT_HELP}</p>
      </div>
    );
  }

  const hello = greeting(view.look.contact_name);
  return (
    <div className="space-y-4 text-center">
      {hello && <p className="text-sm text-slate-600">{hello}</p>}
      <h1 className="text-xl leading-snug font-bold tracking-tight text-balance text-slate-900">
        {askText(view.look.patient_first_name)}
      </h1>
      <p className="text-sm text-slate-700">
        {hospitalLine(view.look.hospital_name)}
      </p>
      <p className="text-sm text-slate-600">
        Pressing the button tells her care team that someone is with her. It
        does not call anyone, and you can only press it once.
      </p>
      {view.problem && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {view.problem}
        </p>
      )}
      <button
        type="button"
        onClick={onConfirm}
        disabled={view.busy}
        className="w-full rounded-lg bg-blue-700 px-5 py-3 text-base font-semibold text-white shadow-sm transition-[background-color,box-shadow] duration-150 ease-out hover:bg-blue-800 active:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-blue-700"
      >
        {view.busy ? "Sending…" : "Yes, I am with her"}
      </button>
      <p className="text-xs text-slate-500">{URGENT_HELP}</p>
    </div>
  );
}
