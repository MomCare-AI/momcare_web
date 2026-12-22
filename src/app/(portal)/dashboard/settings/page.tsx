"use client";

import { useState } from "react";
import { Building2, KeyRound, Mail, ShieldCheck } from "lucide-react";

import { authFetch, clearAccessToken } from "@/core/api/authFetch";
import { clearQueryCache } from "@/core/query/queryClient";
import { checkPassword } from "@/shared/lib/validation";
import { displayNameFor, roleLabelFor, usePortal } from "../portal";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { MfaPanel } from "@/features/security/components/MfaPanel";
import { SessionsPanel } from "@/features/security/components/SessionsPanel";
import { StaffCredentialsPanel } from "@/features/staff/components/StaffCredentialsPanel";
import { Panel } from "@/features/reports/components/Panel";
import { PersonBanner } from "@/features/staff/components/PersonBanner";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";
import { usePageTitle } from "@/hooks/usePageTitle";

import s from "./settings.module.css";

/**
 * Account settings.
 *
 * Only the password lives here so far. Name, phone and gender are set by the
 * hospital when the account is created and are not yet editable — showing them
 * as read-only is more honest than a form that silently discards what is typed.
 *
 * Email, role and hospital are deliberately not editable at all. The email is
 * the sign-in identifier and changing it needs a verification round trip; role
 * and hospital are granted by the organisation, never chosen by the person
 * holding the account.
 */
/**
 * DRF wraps validation messages in lists, even when a serializer raised a
 * single string — {"detail": ["..."]}. Rendering that array happens to look
 * right, which is what makes it easy to miss: the text appears, while any code
 * checking the shape silently takes the wrong branch.
 */
function firstMessage(value: unknown): string | null {
  if (Array.isArray(value))
    return typeof value[0] === "string" ? value[0] : null;
  return typeof value === "string" ? value : null;
}

export default function SettingsPage() {
  usePageTitle("Settings");
  const { user, org, isHospitalAdmin } = usePortal();
  // Reuses the same cached query the Staff page uses - free for anyone
  // who's already visited it this session, and cheap enough regardless.
  const staffQuery = useStaffList();
  const myProfile = staffQuery.data?.find((m) => m.id === user.staff_id);

  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setDone(false);

    // Read the fields themselves — a password manager fills the DOM without
    // firing the events React listens for, so state could be empty while the
    // boxes visibly hold values.
    // Held before the await: after one, React may have detached the event
    // and e.currentTarget can be null, so resetting the form later would throw.
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const current = String(form.get("current_password") ?? "");
    const next = String(form.get("new_password") ?? "");
    const confirm = String(form.get("confirm_password") ?? "");

    if (!current) {
      setError("Enter your current password.");
      return;
    }
    const weak = checkPassword(next, "New password");
    if (weak) {
      setError(weak);
      return;
    }
    if (next !== confirm) {
      setError("The two new passwords don't match.");
      return;
    }

    setSaving(true);
    try {
      const res = await authFetch("/api/auth/password/change/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ current_password: current, new_password: next }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        // The server sends the password validator's own words — too short, too
        // common, too similar to your email. They are more useful than anything
        // this page could invent.
        const detail =
          firstMessage(data?.detail) ??
          firstMessage(data?.new_password) ??
          firstMessage(data?.current_password);
        setError(
          res.status === 429
            ? "Too many attempts. Wait a minute and try again."
            : (detail ?? "Could not change your password. Please try again.")
        );
        return;
      }

      setDone(true);
      formEl.reset();

      // Changing a password ends every session that used the old one,
      // including this one. Sending the user to sign in again is the honest
      // consequence rather than leaving a dead session that fails on the next
      // request for no visible reason.
      clearQueryCache();
      clearAccessToken();
      window.setTimeout(() => {
        // A full page load, not router.push, and deliberately so. The access
        // token and every refresh token for this account have just been
        // invalidated, and a client-side navigation would keep this tab's React
        // tree — including the portal layout's copy of the signed-in user —
        // alive against credentials that no longer work. Reloading is the only
        // way to be certain nothing survives the change.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/login";
      }, 2500);
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setSaving(false);
    }
  };

  const name = displayNameFor(user);
  const professional = user.staff_id ? (
    <Panel
      title="Professional details"
      note="Shown on your profile in System Governance — self-reported, not independently verified."
    >
      {staffQuery.isPending && (
        <Loader size="sm" label="Loading your professional details" />
      )}
      {staffQuery.isError && (
        <p className="mc-alert mc-alert-error" role="alert">
          Could not load your professional details.
        </p>
      )}
      {myProfile && <StaffCredentialsPanel member={myProfile} canEdit plain />}
    </Panel>
  ) : null;

  return (
    <>
      <PageHeader
        title="Settings"
        description={<>Your account at {org.name}.</>}
      />

      <PersonBanner
        id={user.id}
        name={name}
        role={roleLabelFor(user.role_code)}
        facts={[
          {
            icon: <Mail size={16} strokeWidth={1.9} aria-hidden />,
            text: user.email,
          },
          {
            icon: <Building2 size={16} strokeWidth={1.9} aria-hidden />,
            text: org.name,
          },
        ]}
        note={
          <>
            Set by your hospital when your account was created. Your email is
            how you sign in, and your role and hospital are granted by{" "}
            {org.name}. To change any of them, ask your hospital administrator.
          </>
        }
      />

      <div className={s.columns} data-twocol>
        <div className={s.column}>
          {professional}
          <SessionsPanel />
        </div>
        <div className={s.column}>
          <Panel
            title="Change password"
            note="You will be signed out everywhere and asked to sign in again."
          >
            <form onSubmit={handleSubmit} noValidate className={s.password}>
              <div>
                <label className="mc-label" htmlFor="current_password">
                  Current password <span className="mc-req">*</span>
                </label>
                <input
                  id="current_password"
                  name="current_password"
                  type="password"
                  autoComplete="current-password"
                  className="mc-input"
                  required
                />
                <span className="mc-hint">
                  Confirms it is you, not whoever found the screen unlocked.
                </span>
              </div>
              <div>
                <label className="mc-label" htmlFor="new_password">
                  New password <span className="mc-req">*</span>
                </label>
                <input
                  id="new_password"
                  name="new_password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className="mc-input"
                  required
                />
              </div>
              <div>
                <label className="mc-label" htmlFor="confirm_password">
                  Confirm new password <span className="mc-req">*</span>
                </label>
                <input
                  id="confirm_password"
                  name="confirm_password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat it"
                  className="mc-input"
                  required
                />
              </div>

              {error && <p className="mc-alert mc-alert-error">{error}</p>}
              {done && (
                <p className="mc-alert mc-alert-success">
                  <ShieldCheck size={16} strokeWidth={2} aria-hidden /> Password
                  changed. Signing you out — sign in again with the new one.
                </p>
              )}

              <button
                type="submit"
                className="mc-btn"
                disabled={saving || done}
              >
                <KeyRound size={16} strokeWidth={1.9} aria-hidden />
                {saving ? "Changing…" : "Change password"}
              </button>
            </form>
          </Panel>

          {isHospitalAdmin && <MfaPanel />}
        </div>
      </div>
    </>
  );
}
