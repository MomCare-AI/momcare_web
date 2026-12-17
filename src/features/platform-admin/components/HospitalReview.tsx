"use client";

import { useState } from "react";
import Link from "next/link";

import { Skeleton } from "@/components/ui/skeleton";
import { BackButton } from "@/shared/ui/BackButton";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Pair } from "@/shared/ui/Pair";

import { PlatformApiError } from "../api";
import { useDecideHospital, useHospital } from "../hooks/usePlatformAdmin";
import { platformAdminRepository as repo } from "../repositories/platformAdminRepository";
import type { HospitalAction } from "../types";
import { DecisionModal } from "./DecisionModal";
import { DecisionHistory } from "./DecisionHistory";
import { DecisionNotice, useDecisionNotice } from "./DecisionNotice";
import { DetailCard } from "./DetailCard";
import { emailOutcome, fmtDate, fmtDateTime } from "./format";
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

export function HospitalReview({ id }: { id: string }) {
  const query = useHospital(id);
  const decide = useDecideHospital(id);
  const [open, setOpen] = useState<HospitalAction | null>(null);
  const { notice, show, clear } = useDecisionNotice();
  const h = query.data;

  if (query.isPending) {
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">Loading…</span>
        <Skeleton className="h-8 w-72" />
        <Skeleton className="mt-6 h-40 w-full rounded-[var(--r-card)]" />
        <Skeleton className="mt-4 h-40 w-full rounded-[var(--r-card)]" />
      </div>
    );
  }

  if (!h) {
    const missing =
      query.error instanceof PlatformApiError && query.error.status === 404;
    return (
      <EmptyState
        title={
          missing ? "Application not found" : "Could not load this hospital"
        }
        text={
          missing
            ? "It may have been removed, or the link is wrong."
            : (query.error?.message ?? "Try again in a moment.")
        }
      />
    );
  }

  const cfg = open ? CONFIG[open] : null;
  const reviewer = h.review.reviewed_by?.name || h.review.reviewed_by?.email;

  return (
    <>
      <BackButton label="Applications" />
      <div style={{ height: 14 }} />
      <DecisionNotice message={notice} onClose={clear} />
      <div
        style={{
          margin: "14px 0 20px",
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <h1 className="mc-h1">{h.name}</h1>
        <TypeChip type="hospital" />
        <StatusBadge group={h.status} label={h.status_display} />
        {!h.is_active && (
          <span className="mc-badge mc-badge-neutral">Deactivated</span>
        )}
      </div>

      {h.deactivation.pending_request_id && (
        <div className="mc-alert mc-alert-notice" style={{ marginBottom: 14 }}>
          <span>
            This hospital has asked to be deactivated.{" "}
            <Link href="/platform/deactivation-requests" className="mc-link">
              Open the request
            </Link>
          </span>
        </div>
      )}

      <Card style={{ marginBottom: 16 }}>
        <CardHeader>
          <div className="mc-card-title">Decision</div>
        </CardHeader>
        <CardBody>
          {h.review.reviewed_at ? (
            <p style={{ margin: "0 0 12px", fontSize: 13.5 }}>
              Last decision: <strong>{h.status_display}</strong>
              {reviewer ? <> by {reviewer}</> : null} on{" "}
              {fmtDateTime(h.review.reviewed_at)}.
              {h.review.review_note && (
                <>
                  <br />
                  <span style={{ color: "var(--c-body)" }}>
                    Note: {h.review.review_note}
                  </span>
                </>
              )}
            </p>
          ) : (
            <p style={{ margin: "0 0 12px", fontSize: 13.5 }}>
              Not reviewed yet. Check the licence against the issuing
              authority&rsquo;s register before approving.
            </p>
          )}
          {h.available_actions.length > 0 ? (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {h.available_actions.map((a) => (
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
              ))}
            </div>
          ) : (
            <span className="mc-hint">
              No further decisions are possible. A rejected applicant must apply
              again.
            </span>
          )}
        </CardBody>
      </Card>

      <DetailCard title="Hospital">
        <Pair label="Name" value={h.name} />
        <Pair label="Submitted" value={fmtDate(h.submitted_at)} />
        <Pair label="Established" value={fmtDate(h.established_date)} />
        <Pair label="Contact email" value={h.contact.email} />
        <Pair label="Contact phone" value={h.contact.phone} />
        <Pair label="Time zone" value={h.timezone} />
      </DetailCard>

      <DetailCard title="Address">
        <Pair
          label="Street"
          value={[h.address.line1, h.address.line2].filter(Boolean).join(", ")}
        />
        <Pair label="City" value={h.address.city} />
        <Pair label="State / province" value={h.address.state} />
        <Pair label="Postal code" value={h.address.postal_code} />
        <Pair label="Country" value={h.address.country} />
      </DetailCard>

      <DetailCard title="Owner">
        <Pair label="Name" value={h.owner?.name ?? "—"} />
        <Pair label="Email" value={h.owner?.email ?? "—"} />
        <Pair label="Phone" value={h.owner?.phone ?? "—"} />
      </DetailCard>

      <DetailCard title="Licence evidence">
        <Pair label="Licence number (self-declared)" value={h.license_number} />
        <div>
          <div className="mc-pair-label">Licence scan</div>
          <div className="mc-pair-value">
            {h.license.uploaded ? (
              <SignedFileLink
                label="View licence scan"
                load={async () => (await repo.licenceLink(id)).link}
              />
            ) : (
              "Not uploaded"
            )}
          </div>
        </div>
        <Pair
          label="Uploaded"
          value={h.license.uploaded ? fmtDate(h.license.uploaded_at) : "—"}
        />
      </DetailCard>

      <DetailCard title="Size (counts only)">
        <Pair label="Branches" value={String(h.counts.locations)} />
        <Pair label="Staff" value={String(h.counts.staff)} />
        <Pair label="Patients" value={String(h.counts.patients)} />
      </DetailCard>

      {!h.deactivation.is_active && (
        <DetailCard title="Deactivation">
          <Pair
            label="Deactivated"
            value={fmtDateTime(h.deactivation.deactivated_at)}
          />
          <Pair
            label="Reason"
            value={h.deactivation.deactivation_reason || "—"}
          />
        </DetailCard>
      )}

      <DecisionHistory decisions={h.decisions} />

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
