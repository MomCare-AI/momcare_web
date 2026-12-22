"use client";

import { useState } from "react";

import { clearAccessToken } from "@/core/api/authFetch";
import { clearQueryCache } from "@/core/query/queryClient";
import {
  useRevokeAllSessions,
  useRevokeSession,
  useSessions,
} from "@/features/security/hooks";
import {
  clientWords,
  deviceTitle,
  endedBecause,
  when,
} from "@/features/security/sessionWords";
import { messageOf } from "@/features/security/mfaWords";

import {
  ErrorNote,
  InfoNote,
  Panel,
  Pill,
  btnGhost,
  btnSmall,
} from "../../components/ui";

/** Once this device itself is signed out its token is dead: leave with a full load, as a password change does. */
function leave(signInPath: string) {
  clearQueryCache();
  clearAccessToken();
  window.setTimeout(() => {
    window.location.href = signInPath;
  }, 1200);
}

/** Every device signed in to this account, with the means to end any of them. Own sessions only: the server never lists another person's. */
export function SessionsSection({
  signInPath = "/login?portal=ngo",
  onSignedOutEverywhere = leave,
}: {
  signInPath?: string;
  onSignedOutEverywhere?: (signInPath: string) => void;
}) {
  const [includeEnded, setIncludeEnded] = useState(false);
  const [page, setPage] = useState(1);
  const sessions = useSessions(includeEnded, page);
  const revoke = useRevokeSession();
  const revokeAll = useRevokeAllSessions();
  const [confirming, setConfirming] = useState<"others" | "everywhere" | null>(
    null
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const data = sessions.data;
  const othersActive = (data?.results ?? []).some(
    (s) => s.is_active && !s.is_current
  );

  const signOutOne = async (id: string, name: string) => {
    setProblem(null);
    setNotice(null);
    try {
      await revoke.mutateAsync(id);
      setNotice(`${name} was signed out.`);
    } catch (e) {
      setProblem(messageOf(e));
    }
  };

  const signOutMany = async (keepCurrent: boolean) => {
    setProblem(null);
    setNotice(null);
    try {
      const done = await revokeAll.mutateAsync(keepCurrent);
      setConfirming(null);
      if (keepCurrent) {
        setNotice(
          done.revoked === 0
            ? "There were no other devices signed in."
            : `Signed out of ${done.revoked} other ${done.revoked === 1 ? "device" : "devices"}.`
        );
      } else {
        setLeaving(true);
        onSignedOutEverywhere(signInPath);
      }
    } catch (e) {
      setConfirming(null);
      setProblem(messageOf(e));
    }
  };

  return (
    <Panel title="Where you are signed in">
      <p className="ngo-text">
        Each device that has signed in to your account. If you do not recognise
        one, sign it out and change your password.
      </p>
      {leaving && (
        <InfoNote>
          You were signed out everywhere. Taking you to the sign-in page…
        </InfoNote>
      )}
      {notice && !leaving && <InfoNote>{notice}</InfoNote>}
      {problem && <ErrorNote error={new Error(problem)} />}

      <div className="ngo-gaptop">
        {sessions.isPending ? (
          <p className="ngo-text">Loading…</p>
        ) : sessions.isError ? (
          <ErrorNote error={sessions.error} />
        ) : data && data.results.length === 0 ? (
          <p className="ngo-text">No sessions to show.</p>
        ) : (
          <ul className="ngo-list">
            {data?.results.map((s) => (
              <li key={s.id} className="ngo-item">
                <div className="ngo-item-main">
                  <div className="ngo-item-title ngo-inline">
                    {deviceTitle(s)}
                    {s.is_current && <Pill tone="teal">This device</Pill>}
                    {!s.is_active && <Pill tone="slate">Ended</Pill>}
                  </div>
                  <div className="ngo-hint">{clientWords(s)}</div>
                  <div className="ngo-hint">
                    {s.is_active
                      ? `Last used ${when(s.last_used_at)} · started ${when(s.created_at)}`
                      : `${endedBecause(s.revoked_reason)} · ${when(s.revoked_at)}`}
                  </div>
                </div>
                {s.is_active && !s.is_current && (
                  <button
                    type="button"
                    className={btnSmall}
                    aria-label={`Sign out ${deviceTitle(s)}`}
                    disabled={revoke.isPending}
                    onClick={() => void signOutOne(s.id, deviceTitle(s))}
                  >
                    Sign out
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {data && data.total_pages > 1 && (
        <div className="ngo-pager">
          <span>
            Page {data.page} of {data.total_pages} · {data.count} sessions
          </span>
          <span className="ngo-actions">
            <button
              type="button"
              className={btnSmall}
              disabled={data.page <= 1}
              onClick={() => setPage(data.page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className={btnSmall}
              disabled={data.page >= data.total_pages}
              onClick={() => setPage(data.page + 1)}
            >
              Next
            </button>
          </span>
        </div>
      )}

      <div className="ngo-actions ngo-gaptop">
        <button
          type="button"
          className={btnGhost}
          disabled={!othersActive || revokeAll.isPending}
          onClick={() => setConfirming("others")}
        >
          Sign out of all other devices
        </button>
        <button
          type="button"
          className={btnGhost}
          disabled={revokeAll.isPending || leaving}
          onClick={() => setConfirming("everywhere")}
        >
          Sign out everywhere
        </button>
        <label className="ngo-check ngo-push">
          <input
            type="checkbox"
            checked={includeEnded}
            onChange={(e) => {
              setIncludeEnded(e.target.checked);
              setPage(1);
            }}
          />
          Show ended sessions
        </label>
      </div>

      {confirming && (
        <div
          role="alertdialog"
          aria-label="Confirm signing out"
          className="ngo-warn ngo-gaptop ngo-stackgap"
        >
          <p className="ngo-flush">
            <b>
              {confirming === "others"
                ? "Sign out of all other devices?"
                : "Sign out everywhere?"}
            </b>
          </p>
          <p className="ngo-flush">
            {confirming === "others"
              ? "Every other device is signed out at once. This device stays signed in."
              : "Every device, including this one, is signed out. You will need to sign in again."}
          </p>
          <div className="ngo-actions">
            <button
              type="button"
              className={btnSmall}
              disabled={revokeAll.isPending}
              onClick={() => void signOutMany(confirming === "others")}
            >
              {revokeAll.isPending
                ? "Signing out…"
                : confirming === "others"
                  ? "Sign them out"
                  : "Sign out everywhere"}
            </button>
            <button
              type="button"
              className={btnSmall}
              disabled={revokeAll.isPending}
              onClick={() => setConfirming(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </Panel>
  );
}
