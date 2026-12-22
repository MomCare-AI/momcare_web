"use client";

import { useState } from "react";
import {
  MapPin,
  Network,
  PencilLine,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";

import { PlatformApiError } from "@/features/platform-admin/api";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  useIpRuleActions,
  useIpRules,
} from "@/features/platform-admin/securitycentre/hooks";
import type {
  IpRule,
  IpRuleInput,
  IpStatus,
} from "@/features/platform-admin/securitycentre/types";
import lines from "@/features/platform-admin/ui/lines.module.css";
import {
  LoadError,
  NoteCard,
  Nothing,
  Panel,
  Row,
  RowsWait,
} from "@/features/platform-admin/ui/parts";
import { Toggle } from "@/features/platform-admin/ui/Toggle";
import { Modal } from "@/shared/ui/Modal";
import { PageHeader } from "@/shared/ui/PageHeader";

function StatusBox({ status }: { status: IpStatus }) {
  return (
    <NoteCard
      title={
        status.break_glass
          ? "Switched off by the emergency override"
          : status.enforced
            ? "Enforced"
            : "Not enforced"
      }
      items={[
        {
          Icon: ShieldCheck,
          text: status.break_glass
            ? "The hosting setting that switches the allow-list off is on, so every network is allowed."
            : status.enforced
              ? `Sign-in to the console and every console request is refused from any network outside the ${status.active_rules} active ${status.active_rules === 1 ? "rule" : "rules"}.`
              : "With no active rule there is no restriction. The first active rule starts it.",
        },
        {
          Icon: MapPin,
          text: (
            <>
              Your address is{" "}
              <strong>{status.your_address ?? "not readable"}</strong>
              {status.enforced
                ? status.you_are_allowed
                  ? ", which the active rules allow."
                  : ", which the active rules do not allow."
                : "."}
            </>
          ),
        },
        {
          Icon: Users,
          text: "Hospital, NGO and app accounts are never affected. A change that would shut out your own address asks you to confirm first.",
        },
      ]}
    />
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
        <div className="mc-modal-actions" style={{ marginTop: 20 }}>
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
  const { data, isPending, isError, error, refetch } = useIpRules();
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
      <PageHeader title="Network allow-list" />

      {isPending ? (
        <Panel flush>
          <RowsWait count={4} />
        </Panel>
      ) : isError ? (
        <Panel>
          <LoadError
            title="Could not load the allow-list"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        </Panel>
      ) : (
        <>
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

          <Row>
            <Panel
              title="Networks"
              count={data.results.length}
              sub="While any rule is active, a platform admin signing in, every console request and the Django admin site are refused from any other network."
              tools={
                <button
                  type="button"
                  className="mc-btn"
                  onClick={() => setEditing("new")}
                >
                  <Plus size={17} strokeWidth={2} aria-hidden />
                  Add a network
                </button>
              }
              flush
            >
              {data.results.length === 0 ? (
                <Nothing
                  Icon={Network}
                  title="No networks yet"
                  text="Add your own network first, then switch others on. Until a rule is active, nothing is restricted."
                />
              ) : (
                <ul className={lines.lines} aria-label="Networks">
                  {data.results.map((r) => (
                    <li key={r.id}>
                      <span
                        className="mc-dot"
                        data-tone={r.is_active ? "main" : "none"}
                      >
                        <Network size={19} strokeWidth={1.9} aria-hidden />
                      </span>
                      <div className={lines.text}>
                        <p className={lines.name}>
                          {r.label}
                          <code style={{ fontSize: 14 }}>{r.cidr}</code>
                          {r.is_active ? (
                            <span className="mc-badge mc-badge-stable">
                              Active
                            </span>
                          ) : (
                            <span className="mc-badge mc-badge-neutral">
                              Off
                            </span>
                          )}
                        </p>
                        <p className={lines.about}>
                          {[
                            r.created_by ? `Added by ${r.created_by}` : null,
                            r.updated_by
                              ? `Last changed by ${r.updated_by}`
                              : null,
                            fmtDateTime(r.updated_at),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <span className={lines.end}>
                        <button
                          type="button"
                          className="mc-btn-ghost"
                          aria-label={`Change ${r.label}`}
                          onClick={() => setEditing(r)}
                        >
                          <PencilLine size={16} strokeWidth={1.9} aria-hidden />
                          Change
                        </button>
                        <Toggle
                          label={`${r.label} active`}
                          on={r.is_active}
                          disabled={actions.update.isPending}
                          onClick={() => void toggle(r)}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <StatusBox status={data.status} />
          </Row>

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
