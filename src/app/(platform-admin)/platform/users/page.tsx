"use client";

import { usePageGone } from "@/features/platform-admin/hooks/usePageGone";
import { useState } from "react";

import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Pager } from "@/features/platform-admin/components/Pager";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  useAccount,
  useAccountAction,
  useAccounts,
} from "@/features/platform-admin/hooks/usePlatformAdmin";
import type {
  AccountAction,
  AccountFilters,
} from "@/features/platform-admin/types";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";

const ROLES = [
  { value: "platform_admin", label: "Platform admin" },
  { value: "hospital_admin", label: "Hospital admin" },
  { value: "provider", label: "Provider" },
  { value: "nurse", label: "Nurse" },
  { value: "care_manager", label: "Care manager" },
  { value: "patient", label: "Patient" },
  { value: "ngo_admin", label: "NGO admin" },
  { value: "ngo_coordinator", label: "NGO coordinator" },
  { value: "ngo_field_worker", label: "NGO field worker" },
  { value: "family_member", label: "Family member" },
];

interface ActionConfig {
  title: string;
  subtitle: string;
  confirm: string;
  hint: string;
  danger?: boolean;
  done: string;
}

const ACTIONS: Record<AccountAction, ActionConfig> = {
  suspend: {
    title: "Suspend this account",
    subtitle: "Their sessions end now and they cannot sign in.",
    confirm: "Suspend account",
    hint: "Required. Kept in the activity log.",
    danger: true,
    done: "Account suspended.",
  },
  reactivate: {
    title: "Reactivate this account",
    subtitle: "They can sign in again.",
    confirm: "Reactivate account",
    hint: "Optional. Kept in the activity log.",
    done: "Account reactivated.",
  },
  "force-password-reset": {
    title: "Force a password reset",
    subtitle:
      "Their sessions end and a one-time link to choose a new password is emailed. You never see or set a password.",
    confirm: "Send reset link",
    hint: "Optional. Kept in the activity log.",
    done: "Reset link sent.",
  },
  "revoke-sessions": {
    title: "Sign them out everywhere",
    subtitle: "Every device is signed out. They can sign in again.",
    confirm: "Revoke sessions",
    hint: "Optional. Kept in the activity log.",
    done: "Sessions revoked.",
  },
};

function AccountDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const query = useAccount(id);
  const act = useAccountAction();
  const [action, setAction] = useState<AccountAction | null>(null);
  const { notice, show, clear } = useDecisionNotice();
  const a = query.data;

  return (
    <Modal
      open
      onClose={onClose}
      title={a ? a.full_name || a.email : "Account"}
      subtitle={a ? a.email : undefined}
    >
      <DecisionNotice message={notice} onClose={clear} />
      {query.isPending ? (
        <RowSkeleton count={2} variant="plain" />
      ) : !a ? (
        <div className="mc-alert mc-alert-error" role="alert">
          {query.error?.message ?? "The account could not be loaded."}
        </div>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 14,
            }}
          >
            <Pair label="Role" value={a.role_name || a.role_code || "—"} />
            <Pair label="Organization" value={a.organization_name || "—"} />
            <Pair label="Status" value={a.is_active ? "Active" : "Suspended"} />
            <Pair label="Last sign-in" value={fmtDateTime(a.last_login)} />
            <Pair label="Created" value={fmtDateTime(a.created_at)} />
            <Pair label="Open sessions" value={String(a.active_sessions)} />
            <Pair
              label="Two-step sign-in"
              value={a.mfa_enabled ? "On" : "Off"}
            />
          </div>

          {a.is_platform_admin ? (
            <p className="mc-hint" style={{ marginTop: 16 }}>
              This is a platform administrator account. It cannot be changed
              from the console.
            </p>
          ) : (
            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                marginTop: 18,
              }}
            >
              {a.is_active ? (
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-danger"
                  onClick={() => setAction("suspend")}
                >
                  Suspend
                </button>
              ) : (
                <button
                  type="button"
                  className="mc-btn"
                  onClick={() => setAction("reactivate")}
                >
                  Reactivate
                </button>
              )}
              <button
                type="button"
                className="mc-btn-ghost"
                disabled={!a.is_active}
                onClick={() => setAction("force-password-reset")}
              >
                Force password reset
              </button>
              <button
                type="button"
                className="mc-btn-ghost"
                disabled={a.active_sessions === 0}
                onClick={() => setAction("revoke-sessions")}
              >
                Revoke sessions
              </button>
            </div>
          )}

          {action && (
            <DecisionModal
              open
              onClose={() => setAction(null)}
              title={ACTIONS[action].title}
              subtitle={ACTIONS[action].subtitle}
              fieldLabel="Reason"
              hint={ACTIONS[action].hint}
              required={action === "suspend"}
              confirmLabel={ACTIONS[action].confirm}
              danger={ACTIONS[action].danger}
              onConfirm={async (reason) => {
                await act.mutateAsync({ id, action, reason });
                show(ACTIONS[action].done);
              }}
            />
          )}
        </>
      )}
    </Modal>
  );
}

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [active, setActive] = useState<AccountFilters["is_active"]>("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const debounced = useDebouncedValue(search, 250);

  const { data, isPending, isError, error, isPlaceholderData } = useAccounts({
    search: debounced,
    role,
    is_active: active,
    page,
  });
  usePageGone(error, page, setPage);

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Accounts</h1>
          <p className="mc-sub">
            Find any account on the platform. You can suspend or reactivate it,
            end its sessions, or send a password reset link. You never see a
            password, and you cannot change a platform administrator or your own
            account.
          </p>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <SelectField
          className="mc-input"
          style={{ width: "auto" }}
          aria-label="Filter by role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Any role</option>
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          className="mc-input"
          style={{ width: "auto" }}
          aria-label="Filter by status"
          value={active}
          onChange={(e) => {
            setActive(e.target.value as AccountFilters["is_active"]);
            setPage(1);
          }}
        >
          <option value="">Active or suspended</option>
          <option value="true">Active only</option>
          <option value="false">Suspended only</option>
        </SelectField>
        <input
          maxLength={100}
          type="search"
          className="mc-input"
          style={{ flex: "1 1 220px", maxWidth: 320, marginLeft: "auto" }}
          placeholder="Search name or email"
          aria-label="Search accounts"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={5} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load accounts"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No accounts match"
              text="Try a different role or clear the search."
            />
          </CardBody>
        ) : (
          <div
            className="mc-rows"
            aria-busy={isPlaceholderData}
            style={{ opacity: isPlaceholderData ? 0.55 : 1 }}
          >
            {data.results.map((u) => (
              <button
                key={u.id}
                type="button"
                className="mc-row mc-row-link border-x-0 border-t-0 bg-transparent"
                style={{ textAlign: "left", width: "100%" }}
                aria-label={`Open ${u.full_name || u.email}`}
                onClick={() => setOpen(u.id)}
              >
                <div className="mc-row-main">
                  <div className="mc-row-title">{u.full_name || u.email}</div>
                  <div className="mc-row-meta">
                    {u.email} · {u.role_name || u.role_code || "No role"}
                    {u.organization_name && <> · {u.organization_name}</>}
                    {" · "}Last sign-in {fmtDateTime(u.last_login)}
                  </div>
                </div>
                <span
                  className={
                    u.is_active
                      ? "mc-badge mc-badge-stable"
                      : "mc-badge mc-badge-neutral"
                  }
                >
                  {u.is_active ? "Active" : "Suspended"}
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPage}
          busy={isPlaceholderData}
        />
      )}

      {open && <AccountDialog id={open} onClose={() => setOpen(null)} />}
    </>
  );
}
