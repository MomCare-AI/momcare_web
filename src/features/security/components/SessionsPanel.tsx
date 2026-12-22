"use client";

import { useState } from "react";
import { LogOut, Monitor, Smartphone } from "lucide-react";

import { clearAccessToken } from "@/core/api/authFetch";
import { clearQueryCache } from "@/core/query/queryClient";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Panel } from "@/features/reports/components/Panel";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import { useRevokeAllSessions, useRevokeSession, useSessions } from "../hooks";
import { clientWords, deviceTitle, endedBecause, when } from "../sessionWords";
import x from "./security.module.css";

const message = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong.";

/** Sessions shown before "Show all": the list is newest first, and this device is always shown. */
const FIRST = 5;

/** After this device itself is signed out the token is dead: leave with a full load, as a password change does. */
function leave(signInPath: string) {
  clearQueryCache();
  clearAccessToken();
  window.setTimeout(() => {
    window.location.href = signInPath;
  }, 1200);
}

/** Every device signed in to this account, with the means to end any of them. Own sessions only: the server never lists another person's. */
export function SessionsPanel({
  signInPath = "/login",
  onSignedOutEverywhere = leave,
}: {
  signInPath?: string;
  /** What happens once this device itself has been signed out. Defaults to leaving for the sign-in page. */
  onSignedOutEverywhere?: (signInPath: string) => void;
}) {
  const [includeEnded, setIncludeEnded] = useState(false);
  const [everyRow, setEveryRow] = useState(false);
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error } = useSessions(includeEnded, page);
  const revoke = useRevokeSession();
  const revokeAll = useRevokeAllSessions();
  const [confirming, setConfirming] = useState<"others" | "everywhere" | null>(
    null
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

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
      setProblem(message(e));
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
      setProblem(message(e));
    }
  };

  return (
    <Panel
      title="Where you are signed in"
      note="Each device that has signed in to your account. If you do not recognise one, sign it out and change your password."
      flush
      controls={
        <label className={`mc-check ${x.ended}`}>
          <input
            type="checkbox"
            checked={includeEnded}
            onChange={(e) => {
              setIncludeEnded(e.target.checked);
              setPage(1);
              setEveryRow(false);
            }}
          />
          Show ended sessions
        </label>
      }
    >
      <div className={x.inset}>
        {leaving && (
          <div className="mc-alert mc-alert-success" role="status">
            You were signed out everywhere. Taking you to the sign-in page…
          </div>
        )}
        {notice && !leaving && (
          <div className="mc-alert mc-alert-success" role="status">
            {notice}
          </div>
        )}
        {problem && (
          <div className="mc-alert mc-alert-error" role="alert">
            {problem}
          </div>
        )}
      </div>

      {isPending ? (
        <Loader size="sm" label="Loading your sessions" />
      ) : isError ? (
        <EmptyState
          title="Could not load your sessions"
          text={error?.message ?? "Try again in a moment."}
        />
      ) : data.results.length === 0 ? (
        <EmptyState title="No sessions" text="Nothing to show." />
      ) : (
        <div>
          {data.results
            .filter((s, i) => everyRow || i < FIRST || s.is_current)
            .map((s) => {
              const Icon = s.client_type === "mobile" ? Smartphone : Monitor;
              return (
                <article
                  key={s.id}
                  className={x.session}
                  aria-label={deviceTitle(s)}
                  data-ended={s.is_active ? undefined : "true"}
                >
                  <span className="mc-dot" data-tone="soft" aria-hidden>
                    <Icon size={19} strokeWidth={1.9} />
                  </span>
                  <div>
                    <b>
                      {deviceTitle(s)}
                      {s.is_current && (
                        <span className="mc-badge mc-badge-info">
                          This device
                        </span>
                      )}
                      {!s.is_active && (
                        <span className="mc-badge mc-badge-neutral">Ended</span>
                      )}
                    </b>
                    <p>{clientWords(s)}</p>
                    <p className={x.faint}>
                      {s.is_active
                        ? `Last used ${when(s.last_used_at)} · started ${when(s.created_at)}`
                        : `${endedBecause(s.revoked_reason)} · ${when(s.revoked_at)}`}
                    </p>
                  </div>
                  {s.is_active && !s.is_current && (
                    <button
                      type="button"
                      className="mc-btn-ghost mc-btn-sm"
                      aria-label={`Sign out ${deviceTitle(s)}`}
                      disabled={revoke.isPending}
                      onClick={() => void signOutOne(s.id, deviceTitle(s))}
                    >
                      Sign out
                    </button>
                  )}
                </article>
              );
            })}
          {!everyRow && data.results.length > FIRST + 1 && (
            <button
              type="button"
              className={`mc-btn-ghost mc-btn-sm ${x.more}`}
              onClick={() => setEveryRow(true)}
            >
              Show all {data.results.length} on this page
            </button>
          )}
        </div>
      )}

      <div className={x.foot}>
        {data && (
          <Pager
            page={data.page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={setPage}
          />
        )}
        <div className={x.buttons}>
          <button
            type="button"
            className="mc-btn-ghost"
            disabled={!othersActive || revokeAll.isPending}
            onClick={() => setConfirming("others")}
          >
            Sign out of all other devices
          </button>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-danger"
            disabled={revokeAll.isPending || leaving}
            onClick={() => setConfirming("everywhere")}
          >
            <LogOut size={16} strokeWidth={1.9} aria-hidden />
            Sign out everywhere
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirming === "others"}
        title="Sign out of all other devices?"
        message="Every other device is signed out at once. This device stays signed in."
        confirmLabel="Sign them out"
        busy={revokeAll.isPending}
        onConfirm={() => void signOutMany(true)}
        onClose={() => setConfirming(null)}
      />
      <ConfirmDialog
        open={confirming === "everywhere"}
        title="Sign out everywhere?"
        message="Every device, including this one, is signed out. You will need to sign in again."
        confirmLabel="Sign out everywhere"
        busy={revokeAll.isPending}
        onConfirm={() => void signOutMany(false)}
        onClose={() => setConfirming(null)}
      />
    </Panel>
  );
}
