"use client";

import { useState } from "react";

import { PlatformApiError } from "@/features/platform-admin/api";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import { SecurityTabs } from "@/features/platform-admin/securitycentre/components/SecurityTabs";
import {
  useIpRuleActions,
  useIpRules,
} from "@/features/platform-admin/securitycentre/hooks";
import type {
  IpRule,
  IpRuleInput,
  IpStatus,
} from "@/features/platform-admin/securitycentre/types";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

function StatusBox({ status }: { status: IpStatus }) {
  return (
    <Card style={{ marginBottom: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">
            {status.break_glass
              ? "Switched off by the emergency override"
              : status.enforced
                ? "Enforced"
                : "Not enforced"}
          </h2>
          <p className="mc-card-sub">
            {status.break_glass
              ? "The hosting setting that switches the allow-list off is on, so every network is allowed."
              : status.enforced
                ? `Sign-in to the console and every console request is refused from any network outside the ${status.active_rules} active ${status.active_rules === 1 ? "rule" : "rules"}.`
                : "With no active rule there is no restriction. The first active rule starts it."}
          </p>
        </div>
      </CardHeader>
      <CardBody>
        <p style={{ margin: 0 }}>
          Your address is{" "}
          <strong>{status.your_address ?? "not readable"}</strong>
          {status.enforced
            ? status.you_are_allowed
              ? ", which the active rules allow."
              : ", which the active rules do not allow."
            : "."}
        </p>
        <p className="mc-hint" style={{ marginTop: 8 }}>
          Hospital, NGO and app accounts are never affected. A change that would
          shut out your own address asks you to confirm first.
        </p>
      </CardBody>
    </Card>
  );
}

function RuleForm({
  rule,
  yourAddress,
  onClose,
  onSaved,
}: {
  rule?: IpRule;
  yourAddress: string | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const actions = useIpRuleActions();
  const [cidr, setCidr] = useState(rule?.cidr ?? "");
  const [label, setLabel] = useState(rule?.label ?? "");
  const [active, setActive] = useState(rule?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [lockout, setLockout] = useState<string | null>(null);
  const pending = actions.add.isPending || actions.update.isPending;

  const show = (name: string) =>
    (errors[name] ?? []).map((m) => (
      <span key={m} className="mc-field-error">
        {m}
      </span>
    ));

  const save = async (confirmLockout: boolean) => {
    setError(null);
    setErrors({});
    const input: IpRuleInput = {
      cidr: cidr.trim(),
      label: label.trim(),
      is_active: active,
      ...(confirmLockout ? { confirm_lockout: true } : {}),
    };
    try {
      if (rule) {
        const patch: Partial<IpRuleInput> = {};
        if (input.cidr !== rule.cidr) patch.cidr = input.cidr;
        if (input.label !== rule.label) patch.label = input.label;
        if (input.is_active !== rule.is_active)
          patch.is_active = input.is_active;
        if (confirmLockout) patch.confirm_lockout = true;
        await actions.update.mutateAsync({ id: rule.id, input: patch });
      } else {
        await actions.add.mutateAsync(input);
      }
      onSaved(rule ? `${input.label} saved.` : `${input.label} added.`);
    } catch (e) {
      if (
        e instanceof PlatformApiError &&
        e.code === "confirm_lockout_required"
      ) {
        setLockout(e.message);
      } else if (
        e instanceof PlatformApiError &&
        Object.keys(e.fields).length > 0
      ) {
        setErrors(e.fields);
        setError(e.message);
      } else {
        setError(
          e instanceof Error ? e.message : "The rule could not be saved."
        );
      }
    }
  };

  const submit = () => {
    if (!cidr.trim() || !label.trim()) {
      setErrors({
        ...(cidr.trim() ? {} : { cidr: ["Enter a network."] }),
        ...(label.trim()
          ? {}
          : { label: ["Give it a name people will recognise."] }),
      });
      return;
    }
    if (
      rule &&
      cidr.trim() === rule.cidr &&
      label.trim() === rule.label &&
      active === rule.is_active
    ) {
      setError("Change something first.");
      return;
    }
    void save(false);
  };

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={rule ? "Change a network" : "Add a network"}
        subtitle="Allowed networks for the platform console. A rule is switched off, never deleted."
      >
        <div style={{ display: "grid", gap: 14 }}>
          <div>
            <label className="mc-label" htmlFor="ip-cidr">
              Network
            </label>
            <input
              maxLength={50}
              id="ip-cidr"
              className="mc-input"
              placeholder="203.0.113.0/24"
              value={cidr}
              onChange={(e) => setCidr(e.target.value)}
            />
            <span className="mc-hint">
              In CIDR form, such as 203.0.113.0/24 or 2001:db8::/48. A single
              address on its own means just that address.
            </span>
            {yourAddress && !rule && (
              <button
                type="button"
                className="mc-link"
                onClick={() => setCidr(yourAddress)}
              >
                Use my address ({yourAddress})
              </button>
            )}
            {show("cidr")}
          </div>
          <div>
            <label className="mc-label" htmlFor="ip-label">
              Name
            </label>
            <input
              id="ip-label"
              className="mc-input"
              maxLength={100}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
            <span className="mc-hint">
              For example &ldquo;Head office&rdquo;.
            </span>
            {show("label")}
          </div>
          <label className="mc-check" htmlFor="ip-active">
            <input
              id="ip-active"
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            Active
          </label>
        </div>
        {error && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {error}
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            marginTop: 18,
          }}
        >
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="mc-btn"
            disabled={pending}
            onClick={submit}
          >
            {pending ? "Saving…" : rule ? "Save" : "Add network"}
          </button>
        </div>
      </Modal>
      {lockout && (
        <ConfirmDialog
          open
          title="This would shut you out"
          message={`${lockout} If you continue, you will be refused at the next request and will need the emergency override on the hosting service to get back in.`}
          confirmLabel="Shut my address out anyway"
          onConfirm={() => {
            setLockout(null);
            void save(true);
          }}
          onClose={() => setLockout(null)}
        />
      )}
    </>
  );
}

/** The admin IP allow-list: where the platform console may be used from. */
export function IpRules() {
  const { data, isPending, isError, error } = useIpRules();
  const actions = useIpRuleActions();
  const { notice, show, clear } = useDecisionNotice();
  const [editing, setEditing] = useState<IpRule | "new" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<{
    rule: IpRule;
    message: string;
  } | null>(null);

  const toggle = async (rule: IpRule, confirmLockout = false) => {
    setProblem(null);
    try {
      await actions.update.mutateAsync({
        id: rule.id,
        input: {
          is_active: !rule.is_active,
          ...(confirmLockout ? { confirm_lockout: true } : {}),
        },
      });
      setConfirmToggle(null);
      show(`${rule.label} ${rule.is_active ? "switched off" : "switched on"}.`);
    } catch (e) {
      if (
        e instanceof PlatformApiError &&
        e.code === "confirm_lockout_required"
      ) {
        setConfirmToggle({ rule, message: e.message });
      } else {
        setConfirmToggle(null);
        setProblem(
          e instanceof Error ? e.message : "The rule could not be changed."
        );
      }
    }
  };

  return (
    <>
      <h1 className="mc-h1">Security</h1>
      <p className="mc-sub" style={{ marginBottom: 18 }}>
        Where the platform console may be used from. While any rule is active, a
        platform admin signing in, every console request and the Django admin
        site are refused from any other network.
      </p>
      <SecurityTabs />

      {isPending ? (
        <div className="mc-rows">
          <RowSkeleton count={4} variant="plain" />
        </div>
      ) : isError ? (
        <EmptyState
          title="Could not load the allow-list"
          text={error?.message ?? "Try again in a moment."}
        />
      ) : (
        <>
          <StatusBox status={data.status} />
          <DecisionNotice message={notice} onClose={clear} />
          {problem && (
            <div
              className="mc-alert mc-alert-error"
              role="alert"
              style={{ marginBottom: 12 }}
            >
              {problem}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginBottom: 12,
            }}
          >
            <button
              type="button"
              className="mc-btn"
              onClick={() => setEditing("new")}
            >
              Add a network
            </button>
          </div>

          <Card>
            {data.results.length === 0 ? (
              <CardBody>
                <EmptyState
                  title="No networks yet"
                  text="Add your own network first, then switch others on. Until a rule is active, nothing is restricted."
                />
              </CardBody>
            ) : (
              <div className="mc-rows">
                {data.results.map((r) => (
                  <div key={r.id} className="mc-row">
                    <div className="mc-row-main">
                      <div
                        className="mc-row-title"
                        style={{
                          display: "flex",
                          gap: 10,
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        {r.label}
                        <span className="mc-hint" style={{ margin: 0 }}>
                          {r.cidr}
                        </span>
                        {r.is_active ? (
                          <span className="mc-badge mc-badge-stable">
                            Active
                          </span>
                        ) : (
                          <span className="mc-badge mc-badge-neutral">Off</span>
                        )}
                      </div>
                      <div className="mc-row-meta">
                        {[
                          r.created_by ? `Added by ${r.created_by}` : null,
                          r.updated_by
                            ? `Last changed by ${r.updated_by}`
                            : null,
                          fmtDateTime(r.updated_at),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="mc-btn-ghost"
                        aria-label={`Change ${r.label}`}
                        onClick={() => setEditing(r)}
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={r.is_active}
                        aria-label={`${r.label} active`}
                        className={r.is_active ? "mc-btn" : "mc-btn-ghost"}
                        disabled={actions.update.isPending}
                        onClick={() => void toggle(r)}
                      >
                        {r.is_active ? "On" : "Off"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {editing && (
            <RuleForm
              rule={editing === "new" ? undefined : editing}
              yourAddress={data.status.your_address}
              onClose={() => setEditing(null)}
              onSaved={(message) => {
                setEditing(null);
                show(message);
              }}
            />
          )}
          {confirmToggle && (
            <ConfirmDialog
              open
              title="This would shut you out"
              message={`${confirmToggle.message} If you continue, you will be refused at the next request and will need the emergency override on the hosting service to get back in.`}
              confirmLabel="Shut my address out anyway"
              onConfirm={() => void toggle(confirmToggle.rule, true)}
              onClose={() => setConfirmToggle(null)}
            />
          )}
        </>
      )}
    </>
  );
}
