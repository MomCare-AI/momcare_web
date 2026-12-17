"use client";

import { useState } from "react";
import { Eye, EyeOff, FileText } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { formatFileSize } from "@/shared/registration/documents";
import { BackButton } from "@/shared/ui/BackButton";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Pair } from "@/shared/ui/Pair";

import { PlatformApiError } from "../api";
import {
  useDecideNgo,
  useDecideNgoDocument,
  useNgo,
  useRequestNgoInfo,
} from "../hooks/usePlatformAdmin";
import { platformAdminRepository as repo } from "../repositories/platformAdminRepository";
import type { NgoAction, NgoDocument } from "../types";
import { DecisionModal } from "./DecisionModal";
import { DecisionNotice, useDecisionNotice } from "./DecisionNotice";
import { DetailCard } from "./DetailCard";
import {
  emailLabel,
  emailOutcome,
  fmtDate,
  fmtDateTime,
  maskNationalId,
} from "./format";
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

/** `start_review` has no dialog: it is a single click. */
const CONFIG: Record<Exclude<NgoAction, "start_review">, Config> = {
  approve: {
    label: "Verify NGO",
    title: "Verify this NGO",
    subtitle:
      "It will show as “Verified by MomCare”. MomCare then creates the representative’s account and emails the invitation.",
    fieldLabel: "Review note",
    hint: "Optional. Record which register you checked, when, and any call made.",
    confirm: "Verify NGO",
  },
  reject: {
    label: "Reject",
    title: "Reject this application",
    subtitle: "The applicant will need to apply again.",
    fieldLabel: "Reason",
    hint: "Required. This is stored with the decision.",
    confirm: "Reject application",
    danger: true,
  },
  suspend: {
    label: "Suspend",
    title: "Suspend this NGO",
    subtitle: "Its access is revoked until it is reactivated.",
    fieldLabel: "Reason",
    hint: "Required. This is stored with the decision.",
    confirm: "Suspend NGO",
    danger: true,
  },
  reactivate: {
    label: "Reactivate",
    title: "Reactivate this NGO",
    subtitle: "Its access is restored.",
    fieldLabel: "Review note",
    hint: "Optional.",
    confirm: "Reactivate NGO",
  },
};

const PAST: Record<Exclude<NgoAction, "start_review">, string> = {
  approve: "verified by MomCare",
  reject: "rejected",
  suspend: "suspended",
  reactivate: "reactivated",
};

const DOC_BADGE: Record<NgoDocument["status"], { label: string; cls: string }> =
  {
    pending: { label: "Pending", cls: "mc-badge mc-badge-medium" },
    verified: { label: "Verified", cls: "mc-badge mc-badge-stable" },
    rejected: { label: "Rejected", cls: "mc-badge mc-badge-critical" },
  };

export function NgoReview({ id }: { id: string }) {
  const query = useNgo(id);
  const decide = useDecideNgo(id);
  const decideDoc = useDecideNgoDocument(id);
  const requestInfo = useRequestNgoInfo(id);

  const [dialog, setDialog] = useState<Exclude<
    NgoAction,
    "start_review"
  > | null>(null);
  const [rejectDoc, setRejectDoc] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [showId, setShowId] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { notice, show, clear } = useDecisionNotice();

  const n = query.data;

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

  if (!n) {
    const missing =
      query.error instanceof PlatformApiError && query.error.status === 404;
    return (
      <EmptyState
        title={missing ? "Application not found" : "Could not load this NGO"}
        text={
          missing
            ? "It may have been removed, or the link is wrong."
            : (query.error?.message ?? "Try again in a moment.")
        }
      />
    );
  }

  const inReview = n.status === "under_review";
  const missingRequired = n.unverified_required_documents;
  const canAskInfo = n.status === "pending" || n.status === "under_review";
  const docName = (code: string) =>
    n.documents.find((d) => d.type === code)?.type_label ??
    code.replace(/_/g, " ");

  const run = async (fn: () => Promise<unknown>, message?: string) => {
    setActionError(null);
    try {
      await fn();
      if (message) show(message);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  const cfg = dialog ? CONFIG[dialog] : null;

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
        <h1 className="mc-h1">{n.organization.name}</h1>
        <TypeChip type="ngo" />
        <StatusBadge group={n.group} label={n.status_label} />
      </div>

      {actionError && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 14 }}
        >
          {actionError}
        </div>
      )}

      <Card style={{ marginBottom: 16 }}>
        <CardHeader>
          <div className="mc-card-title">Decision</div>
        </CardHeader>
        <CardBody>
          <p style={{ margin: "0 0 12px", fontSize: 13.5 }}>
            {n.status === "pending" &&
              "Start the review to check the documents. Uploading a certificate does not verify an NGO: check the registration against the issuing authority yourself."}
            {n.status === "under_review" &&
              "Check each document, then verify or reject the NGO. Both required documents must be verified before you can verify the NGO."}
            {n.status === "verified" && (
              <>
                <strong>✓ {n.badge ?? "Verified by MomCare"}.</strong> Not a
                government verification.
              </>
            )}
            {(n.status === "rejected" || n.status === "suspended") && (
              <>
                {n.status_label}
                {n.status_reason && <>: {n.status_reason}</>}
              </>
            )}
          </p>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {n.available_actions.map((a) =>
              a === "start_review" ? (
                <button
                  key={a}
                  type="button"
                  className="mc-btn"
                  disabled={decide.isPending}
                  onClick={() =>
                    run(async () => {
                      const out = await decide.mutateAsync({
                        action: a,
                        note: "",
                      });
                      show(`Review started.${emailOutcome(out.email_status)}`);
                    })
                  }
                >
                  Start review
                </button>
              ) : (
                <button
                  key={a}
                  type="button"
                  className={
                    CONFIG[a].danger ? "mc-btn-ghost mc-btn-danger" : "mc-btn"
                  }
                  disabled={a === "approve" && missingRequired.length > 0}
                  onClick={() => setDialog(a)}
                >
                  {CONFIG[a].label}
                </button>
              )
            )}
            {canAskInfo && (
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => setInfoOpen(true)}
              >
                Request more information
              </button>
            )}
          </div>
          {inReview && missingRequired.length > 0 && (
            <span className="mc-hint">
              Verify {missingRequired.map(docName).join(" and ")} to enable
              &ldquo;Verify NGO&rdquo;.
            </span>
          )}
        </CardBody>
      </Card>

      <DetailCard title="Organization">
        <Pair label="Name" value={n.organization.name} />
        <Pair label="Official email" value={n.organization.email} />
        <Pair label="Official phone" value={n.organization.phone} />
        <Pair label="Website" value={n.organization.website || "—"} />
        <Pair label="Country" value={n.organization.country} />
        <Pair label="Province" value={n.organization.province ?? "—"} />
        <Pair label="District" value={n.organization.district ?? "—"} />
        <Pair label="Address" value={n.organization.address} />
        <Pair
          label="Areas of operation"
          value={n.service_areas.map((a) => a.label).join("; ") || "—"}
        />
        <Pair label="Submitted" value={fmtDate(n.submitted_at)} />
        <Pair
          label="Declaration accepted"
          value={fmtDateTime(n.declaration_accepted_at)}
        />
      </DetailCard>

      <DetailCard title="Registration">
        <Pair label="Registration authority" value={n.legal.authority} />
        <Pair label="Registration type" value={n.legal.type} />
        <Pair label="Registration number" value={n.legal.registration_number} />
        <Pair
          label="Registration date"
          value={fmtDate(n.legal.registration_date)}
        />
        <Pair
          label="Expiry / renewal"
          value={
            n.legal.expiry_date ? fmtDate(n.legal.expiry_date) : "None given"
          }
        />
        <Pair label="NTN / tax number" value={n.legal.ntn || "—"} />
      </DetailCard>

      <DetailCard title="Authorized representative">
        <Pair label="Name" value={n.representative.name} />
        <div>
          <div className="mc-pair-label">National ID</div>
          <div
            className="mc-pair-value"
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <span>
              {showId
                ? n.representative.national_id
                : maskNationalId(n.representative.national_id)}
            </span>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() => setShowId((v) => !v)}
              aria-label={showId ? "Hide national ID" : "Show national ID"}
            >
              {showId ? (
                <EyeOff size={14} aria-hidden />
              ) : (
                <Eye size={14} aria-hidden />
              )}
            </button>
          </div>
        </div>
        <Pair label="Designation" value={n.representative.designation} />
        <Pair label="Email" value={n.representative.email} />
        <Pair label="Phone" value={n.representative.phone} />
      </DetailCard>

      <Card style={{ marginBottom: 16 }}>
        <CardHeader>
          <div>
            <div className="mc-card-title">Documents</div>
            <div className="mc-card-sub">
              Files open through a short link that expires; each one is recorded
              in the audit log.
            </div>
          </div>
        </CardHeader>
        <div className="mc-rows">
          {n.documents.map((d) => {
            const badge = DOC_BADGE[d.status];
            return (
              <div key={d.id} className="mc-row">
                <FileText
                  size={18}
                  aria-hidden
                  style={{ color: "var(--c-faint)" }}
                />
                <div className="mc-row-main">
                  <div className="mc-row-title">
                    {d.type_label}
                    {d.required && (
                      <span
                        className="mc-hint"
                        style={{ display: "inline", marginLeft: 8 }}
                      >
                        required
                      </span>
                    )}
                  </div>
                  <div className="mc-row-meta">
                    {d.file_name} · {formatFileSize(d.size_bytes)}
                    {d.rejection_reason && <> · Reason: {d.rejection_reason}</>}
                  </div>
                  <div style={{ marginTop: 6 }}>
                    <SignedFileLink
                      label="View file"
                      load={async () =>
                        (await repo.ngoDocumentLink(id, d.id)).link
                      }
                    />
                  </div>
                </div>
                <span className={badge.cls}>{badge.label}</span>
                {inReview && (
                  <div
                    className="mc-row-actions"
                    style={{ display: "flex", gap: 8 }}
                  >
                    {d.status !== "verified" && (
                      <button
                        type="button"
                        className="mc-btn mc-btn-sm"
                        disabled={decideDoc.isPending}
                        onClick={() =>
                          run(
                            () =>
                              decideDoc.mutateAsync({
                                documentId: d.id,
                                decision: "verified",
                                reason: "",
                              }),
                            "Document verified."
                          )
                        }
                      >
                        Verify
                      </button>
                    )}
                    {d.status !== "rejected" && (
                      <button
                        type="button"
                        className="mc-btn-ghost mc-btn-sm"
                        onClick={() => setRejectDoc(d.id)}
                      >
                        Reject
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {n.info_requests.length > 0 && (
        <Card style={{ marginBottom: 16 }}>
          <CardHeader>
            <div className="mc-card-title">Information requests</div>
          </CardHeader>
          <div className="mc-rows">
            {n.info_requests.map((r) => (
              <div key={r.id} className="mc-row">
                <div className="mc-row-main">
                  <div className="mc-row-title">{r.message}</div>
                  <div className="mc-row-meta">
                    {fmtDateTime(r.at)}
                    {r.requested_by_email && <> · {r.requested_by_email}</>}
                    {emailLabel(r.email_status) && (
                      <> · {emailLabel(r.email_status)}</>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {n.admin_user && (
        <DetailCard title="NGO account">
          <Pair label="Administrator" value={n.admin_user.email} />
          <Pair
            label="Password"
            value={
              n.admin_user.requires_password_reset
                ? "Not set yet: the invitation has not been used"
                : "Set by the administrator"
            }
          />
        </DetailCard>
      )}

      {cfg && dialog && (
        <DecisionModal
          open
          onClose={() => setDialog(null)}
          title={cfg.title}
          subtitle={cfg.subtitle}
          fieldLabel={cfg.fieldLabel}
          hint={cfg.hint}
          required={n.reason_required_actions.includes(dialog)}
          confirmLabel={cfg.confirm}
          danger={cfg.danger}
          onConfirm={async (note) => {
            const out = await decide.mutateAsync({ action: dialog, note });
            show(
              `${n.organization.name} ${PAST[dialog]}.${emailOutcome(out.email_status)}`
            );
          }}
        />
      )}

      {rejectDoc && (
        <DecisionModal
          open
          onClose={() => setRejectDoc(null)}
          title="Reject this document"
          subtitle="The reason is stored with the document."
          fieldLabel="Reason"
          hint="Required."
          required
          confirmLabel="Reject document"
          danger
          onConfirm={async (reason) => {
            await decideDoc.mutateAsync({
              documentId: rejectDoc,
              decision: "rejected",
              reason,
            });
            show("Document rejected.");
          }}
        />
      )}

      {infoOpen && (
        <DecisionModal
          open
          onClose={() => setInfoOpen(false)}
          title="Request more information"
          subtitle="The applicant is emailed this message, and it stays on the application."
          fieldLabel="What do you need?"
          hint="Be specific, for example which document or detail is missing."
          required
          confirmLabel="Send request"
          onConfirm={async (message) => {
            const out = await requestInfo.mutateAsync(message);
            show(
              out.email_sent
                ? "Request sent to the applicant."
                : "Request recorded, but the email could not be sent."
            );
          }}
        />
      )}
    </>
  );
}
