"use client";

import { usePageGone } from "@/features/platform-admin/hooks/usePageGone";
import { useState, type ReactNode } from "react";
import {
  KeyRound,
  LogOut,
  ShieldCheck,
  UserRoundCheck,
  UserRoundX,
  Users,
} from "lucide-react";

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
  Account,
  AccountAction,
  AccountFilters,
} from "@/features/platform-admin/types";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { AccountCharts } from "@/features/platform-admin/components/AccountCharts";
import {
  DataTable,
  Facts,
  FilterBar,
  LoadError,
  Nothing,
  Panel,
  PersonWho,
  RowsWait,
  SearchBox,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { ROLES } from "@/features/platform-admin/ui/roles";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";
import { PageHeader } from "@/shared/ui/PageHeader";
import { SelectField } from "@/shared/ui/SelectField";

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
        <Loader size="sm" label="Loading the account" />
      ) : !a ? (
        <div className="mc-alert mc-alert-error" role="alert">
          {query.error?.message ?? "The account could not be loaded."}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
            <PersonWho
              id={a.id}
              size={64}
              name={a.role_name || a.role_code || "No role yet"}
              sub={a.organization_name || "No organization"}
            />
            <AccountBadge active={a.is_active} />
          </div>
          <Facts
            items={[
              { label: "Last sign-in", value: fmtDateTime(a.last_login) },
              { label: "Created", value: fmtDateTime(a.created_at) },
              { label: "Open sessions", value: String(a.active_sessions) },
              {
                label: "Two-step sign-in",
                value: a.mfa_enabled ? "On" : "Off",
              },
            ]}
          />

          {a.is_platform_admin ? (
            <p
              className="mc-alert mc-alert-notice"
              style={{ margin: "20px 0 0" }}
            >
              <ShieldCheck size={18} strokeWidth={1.9} aria-hidden />
              <span>
                This is a platform administrator account. It cannot be changed
                from the console.
              </span>
            </p>
          ) : (
            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                marginTop: 24,
              }}
            >
              {a.is_active ? (
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-danger"
                  onClick={() => setAction("suspend")}
                >
                  <UserRoundX size={16} strokeWidth={2} aria-hidden />
                  Suspend
                </button>
              ) : (
                <button
                  type="button"
                  className="mc-btn"
                  onClick={() => setAction("reactivate")}
                >
                  <UserRoundCheck size={16} strokeWidth={2} aria-hidden />
                  Reactivate
                </button>
              )}
              <button
                type="button"
                className="mc-btn-ghost"
                disabled={!a.is_active}
                onClick={() => setAction("force-password-reset")}
              >
                <KeyRound size={16} strokeWidth={2} aria-hidden />
                Force password reset
              </button>
              <button
                type="button"
                className="mc-btn-ghost"
                disabled={a.active_sessions === 0}
                onClick={() => setAction("revoke-sessions")}
              >
                <LogOut size={16} strokeWidth={2} aria-hidden />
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

function AccountBadge({ active }: { active: boolean }): ReactNode {
  return (
    <span
      className={
        active ? "mc-badge mc-badge-stable" : "mc-badge mc-badge-neutral"
      }
    >
      {active ? "Active" : "Suspended"}
    </span>
  );
}

const COLUMNS: Column<Account>[] = [
  {
    key: "name",
    label: "Person",
    width: "minmax(0, 2fr)",
    cell: (u) => (
      <PersonWho
        id={u.id}
        name={u.full_name || u.email}
        sub={u.full_name ? u.email : undefined}
      />
    ),
  },
  {
    key: "role",
    label: "Role",
    width: "minmax(0, 1fr)",
    cell: (u) => u.role_name || u.role_code || "No role",
  },
  {
    key: "organization",
    label: "Organization",
    width: "minmax(0, 1.5fr)",
    full: true,
    cell: (u) => u.organization_name || "—",
  },
  {
    key: "seen",
    label: "Last sign-in",
    width: "minmax(0, 1.1fr)",
    cell: (u) => (u.last_login ? fmtDateTime(u.last_login) : "Never"),
  },
  {
    key: "status",
    label: "Status",
    width: "112px",
    cell: (u) => <AccountBadge active={u.is_active} />,
  },
];

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [active, setActive] = useState<AccountFilters["is_active"]>("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const debounced = useDebouncedValue(search, 250);

  const {
    data,
    isPending,
    isError,
    error,
    isPlaceholderData,
    dataUpdatedAt,
    refetch,
  } = useAccounts({
    search: debounced,
    role,
    is_active: active,
    page,
  });
  usePageGone(error, page, setPage);

  return (
    <>
      <PageHeader title="Accounts" />

      <FilterBar>
        <SelectField
          className="mc-input"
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
        <SearchBox
          label="Search accounts"
          placeholder="Name or email"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </FilterBar>

      {isPending ? (
        <Panel>
          <Loader kind="report" label="Counting accounts" />
        </Panel>
      ) : (
        data &&
        data.results.length > 0 && (
          <AccountCharts
            rows={data.results}
            total={data.count}
            readAt={dataUpdatedAt}
            role={role}
            onRole={(value) => {
              setRole(value);
              setPage(1);
            }}
          />
        )
      )}

      <Panel
        title="Accounts"
        count={data?.count}
        sub="You never see a password here, and cannot change a platform administrator or your own account."
        flush
      >
        {isPending ? (
          <RowsWait />
        ) : isError ? (
          <LoadError
            title="Could not load accounts"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length === 0 ? (
          <Nothing
            Icon={Users}
            title="No accounts match"
            text="Try a different role or clear the search."
          />
        ) : (
          <DataTable
            label="Accounts"
            columns={COLUMNS}
            rows={data.results}
            keyOf={(u) => u.id}
            onOpen={(u) => setOpen(u.id)}
            nameOf={(u) => `Open ${u.full_name || u.email}`}
            busy={isPlaceholderData}
          />
        )}
      </Panel>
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
