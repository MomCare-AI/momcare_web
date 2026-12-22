"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  FileSearch,
  HeartPulse,
  Power,
  ScrollText,
  Users,
} from "lucide-react";

import { Loader } from "@/shared/ui/Loader";

import { PlatformApiError } from "../api";
import { useDecideHospital, useHospital } from "../hooks/usePlatformAdmin";
import { platformAdminRepository as repo } from "../repositories/platformAdminRepository";
import type { HospitalAction, HospitalDetail } from "../types";
import {
  Counters,
  Facts,
  LoadError,
  Nothing,
  Panel,
  PersonWho,
  Row,
  Stack,
} from "../ui/parts";
import { BackTo } from "./BackTo";
import { DecisionModal } from "./DecisionModal";
import { DecisionHistory } from "./DecisionHistory";
import { DecisionNotice, useDecisionNotice } from "./DecisionNotice";
import { emailOutcome, fmtDate, fmtDateTime, num } from "./format";
import { ReviewHero, type Step } from "./ReviewHero";
import { SignedFileLink } from "./SignedFileLink";
import { StatusBadge, TypeChip } from "./StatusBadge";

interface Config {
  label: string;
  title: string;
  subtitle: string;
  fieldLabel: string;
  hint?: string;
  confirm: string;
  danger?: boolean;
}

const CONFIG: Record<HospitalAction, Config> = {
  approve: {
    label: "Approve",
    title: "Approve this hospital",
    subtitle: "The owner can sign in and start using MomCare.",
    fieldLabel: "Review note",
    hint: "Optional. Record what you checked: which register, when, and any call made.",
    confirm: "Approve hospital",
  },
  reject: {
    label: "Reject",
    title: "Reject this application",
    subtitle: "The applicant stays locked out and must apply again.",
    fieldLabel: "Reason",
    hint: "Required. This is stored and sent to the applicant.",
    confirm: "Reject application",
    danger: true,
  },
  suspend: {
    label: "Suspend",
    title: "Suspend this hospital",
    subtitle: "Everyone in the hospital loses access immediately.",
    fieldLabel: "Reason",
    hint: "Required. This is stored with the decision.",
    confirm: "Suspend hospital",
    danger: true,
  },
  reactivate: {
    label: "Reactivate",
    title: "Reactivate this hospital",
    subtitle: "Access is restored for the hospital's staff.",
    fieldLabel: "Review note",
    hint: "Optional.",
    confirm: "Reactivate hospital",
  },
};

const PAST: Record<HospitalAction, string> = {
  approve: "approved",
  reject: "rejected",
  suspend: "suspended",
  reactivate: "reactivated",
};

/** Sent, reviewed, decided: where this hospital is on that way. */
function stepsOf(h: HospitalDetail): Step[] {
  const decided = Boolean(h.review.reviewed_at) || h.status !== "pending";
  const last: Step =
    h.status === "pending"
      ? { label: "Decision", state: "next" }
      : {
          label: h.status_display,
          state: h.status === "approved" ? "done" : "stopped",
        };
  return [
    { label: "Submitted", note: fmtDate(h.submitted_at), state: "done" },
    decided
      ? {
          label: "Reviewed",
          note: h.review.reviewed_at
            ? fmtDate(h.review.reviewed_at)
            : "No date kept",
          state: "done",
        }
      : { label: "Review", note: "Waiting for you", state: "now" },
    last,
  ];
}

export function HospitalReview({ id }: { id: string }) {
  const query = useHospital(id);
  const decide = useDecideHospital(id);
  const [open, setOpen] = useState<HospitalAction | null>(null);
  const { notice, show, clear } = useDecisionNotice();
  const h = query.data;

  const back = <BackTo label="Applications" href="/platform/applications" />;

  if (query.isPending) {
    return (
      <>
        {back}
        <Panel>
          <Loader label="Opening the application" />
        </Panel>
      </>
    );
  }

  if (!h) {
    const missing =
      query.error instanceof PlatformApiError && query.error.status === 404;
    return (
      <>
        {back}
        <Panel>
          {missing ? (
            <Nothing
              Icon={FileSearch}
              title="Application not found"
              text="It may have been removed, or the link is wrong."
            />
          ) : (
            <LoadError
              title="Could not load this hospital"
              message={query.error?.message}
              onRetry={() => void query.refetch()}
            />
          )}
        </Panel>
      </>
    );
  }

  const cfg = open ? CONFIG[open] : null;
  const reviewer = h.review.reviewed_by?.name || h.review.reviewed_by?.email;

  const { address } = h;

  return (
    <>
      {back}
      <DecisionNotice message={notice} onClose={clear} />

      {h.deactivation.pending_request_id && (
        <div className="mc-alert mc-alert-notice" style={{ marginBottom: 16 }}>
          <Power size={18} strokeWidth={1.9} aria-hidden />
          <span>
            This hospital has asked to be deactivated.{" "}
            <Link href="/platform/deactivation-requests" className="mc-link">
              Open the request
            </Link>
          </span>
        </div>
      )}

      <ReviewHero
        type="hospital"
        name={h.name}
        meta={[address.city, address.state, address.country]
          .filter(Boolean)
          .join(", ")}
        badges={
          <>
            <TypeChip type="hospital" />
            <StatusBadge group={h.status} label={h.status_display} />
            {!h.is_active && (
              <span className="mc-badge mc-badge-neutral">Deactivated</span>
            )}
          </>
        }
        steps={stepsOf(h)}
        actions={
          h.available_actions.length > 0
            ? h.available_actions.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={
                    CONFIG[a].danger ? "mc-btn-ghost mc-btn-danger" : "mc-btn"
                  }
                  onClick={() => setOpen(a)}
                >
                  {CONFIG[a].label}
                </button>
              ))
            : undefined
        }
      >
        {h.review.reviewed_at ? (
          <>
            Last decision: <strong>{h.status_display}</strong>
            {reviewer ? <> by {reviewer}</> : null} on{" "}
            {fmtDateTime(h.review.reviewed_at)}.
            {h.review.review_note && (
              <>
                <br />
                <span>Note: {h.review.review_note}</span>
              </>
            )}
          </>
        ) : h.status !== "pending" ? (
          "No review is on record for this hospital."
        ) : (
          <>
            Not reviewed yet. Check the licence against the issuing
            authority&rsquo;s register before approving.
          </>
        )}
        {h.available_actions.length === 0 && (
          <span style={{ display: "block", marginTop: 6 }}>
            No further decisions are possible. A rejected applicant must apply
            again.
          </span>
        )}
      </ReviewHero>

      <Counters
        columns={3}
        items={[
          {
            label: "Branches",
            value: num(h.counts.locations),
            Icon: Building2,
            tone: "main",
          },
          {
            label: "Staff",
            value: num(h.counts.staff),
            Icon: Users,
            tone: "lime",
          },
          {
            label: "Patients",
            value: num(h.counts.patients),
            Icon: HeartPulse,
            tone: "green",
          },
        ]}
      />

      <Row split="side">
        <Stack>
          <Panel title="Hospital">
            <Facts
              columns={3}
              items={[
                { label: "Name", value: h.name },
                { label: "Submitted", value: fmtDate(h.submitted_at) },
                { label: "Established", value: fmtDate(h.established_date) },
                { label: "Contact email", value: h.contact.email },
                { label: "Contact phone", value: h.contact.phone },
                { label: "Time zone", value: h.timezone },
              ]}
            />
          </Panel>
          <Panel title="Address">
            <Facts
              columns={3}
              items={[
                {
                  label: "Street",
                  value: [address.line1, address.line2]
                    .filter(Boolean)
                    .join(", "),
                },
                { label: "City", value: address.city },
                { label: "State / province", value: address.state },
                { label: "Postal code", value: address.postal_code },
                { label: "Country", value: address.country },
              ]}
            />
          </Panel>
          <DecisionHistory decisions={h.decisions} />
        </Stack>

        <Stack>
          <Panel title="Licence evidence">
            <Facts
              columns={1}
              items={[
                {
                  label: "Licence number (self-declared)",
                  value: h.license_number,
                },
                {
                  label: "Licence scan",
                  value: h.license.uploaded ? (
                    <SignedFileLink
                      label="View licence scan"
                      Icon={ScrollText}
                      load={async () => (await repo.licenceLink(id)).link}
                    />
                  ) : (
                    "Not uploaded"
                  ),
                },
                {
                  label: "Uploaded",
                  value: h.license.uploaded
                    ? fmtDate(h.license.uploaded_at)
                    : "—",
                },
              ]}
            />
          </Panel>
          <Panel title="Owner">
            {h.owner ? (
              <>
                <PersonWho id={h.owner.id} size={58} name={h.owner.name} />
                <div style={{ height: 18 }} />
                <Facts
                  columns={1}
                  items={[
                    { label: "Email", value: h.owner.email },
                    { label: "Phone", value: h.owner.phone },
                  ]}
                />
              </>
            ) : (
              <p className="mc-chart-empty">No owner account.</p>
            )}
          </Panel>
          {!h.deactivation.is_active && (
            <Panel title="Deactivation">
              <Facts
                columns={1}
                items={[
                  {
                    label: "Deactivated",
                    value: fmtDateTime(h.deactivation.deactivated_at),
                  },
                  {
                    label: "Reason",
                    value: h.deactivation.deactivation_reason,
                  },
                ]}
              />
            </Panel>
          )}
        </Stack>
      </Row>

      {cfg && open && (
        <DecisionModal
          open
          onClose={() => setOpen(null)}
          title={cfg.title}
          subtitle={cfg.subtitle}
          fieldLabel={cfg.fieldLabel}
          hint={cfg.hint}
          required={h.reason_required_actions.includes(open)}
          confirmLabel={cfg.confirm}
          danger={cfg.danger}
          onConfirm={async (note) => {
            const out = await decide.mutateAsync({ action: open, note });
            show(`${h.name} ${PAST[open]}.${emailOutcome(out.email_status)}`);
          }}
        />
      )}
    </>
  );
}
