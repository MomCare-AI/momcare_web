"use client";

import { useState } from "react";
import {
  CircleAlert,
  Eye,
  EyeOff,
  FileCheck2,
  FileSearch,
  FileText,
  FileX2,
  MessageCircleQuestion,
  type LucideIcon,
} from "lucide-react";

import { formatFileSize } from "@/shared/registration/documents";
import { Loader } from "@/shared/ui/Loader";

import { PlatformApiError } from "../api";
import {
  useDecideNgo,
  useDecideNgoDocument,
  useNgo,
  useRequestNgoInfo,
} from "../hooks/usePlatformAdmin";
import { platformAdminRepository as repo } from "../repositories/platformAdminRepository";
import type { NgoAction, NgoDetail, NgoDocument } from "../types";
import {
  Facts,
  LoadError,
  Nothing,
  Panel,
  PersonWho,
  Row,
  Stack,
  type DotTone,
} from "../ui/parts";
import { BackTo } from "./BackTo";
import { DecisionModal } from "./DecisionModal";
import { DecisionNotice, useDecisionNotice } from "./DecisionNotice";
import {
  emailLabel,
  emailOutcome,
  fmtDate,
  fmtDateTime,
  maskNationalId,
} from "./format";
import history from "./history.module.css";
import s from "./ngoReview.module.css";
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

const DOC_LOOK: Record<
  NgoDocument["status"],
  { label: string; cls: string; Icon: LucideIcon; tone: DotTone }
> = {
  pending: {
    label: "Pending",
    cls: "mc-badge mc-badge-medium",
    Icon: FileText,
    tone: "soft",
  },
  verified: {
    label: "Verified",
    cls: "mc-badge mc-badge-stable",
    Icon: FileCheck2,
    tone: "green",
  },
  rejected: {
    label: "Rejected",
    cls: "mc-badge mc-badge-critical",
    Icon: FileX2,
    tone: "high",
  },
};

/** Sent, in review, decided: where this NGO is on that way. */
function stepsOf(n: NgoDetail): Step[] {
  const open = n.status === "pending" || n.status === "under_review";
  const review: Step = open
    ? n.status === "pending"
      ? { label: "Review", note: "Not started", state: "now" }
      : { label: "In review", note: "Waiting for you", state: "now" }
    : {
        label: "Reviewed",
        note: n.reviewed_at ? fmtDate(n.reviewed_at) : undefined,
        state: "done",
      };
  const last: Step = open
    ? { label: "Verification", state: "next" }
    : n.status === "verified"
      ? {
          label: "Verified",
          note: n.verified_at ? fmtDate(n.verified_at) : undefined,
          state: "done",
        }
      : {
          label: n.status === "rejected" ? "Rejected" : "Suspended",
          state: "stopped",
        };
  return [
    { label: "Submitted", note: fmtDate(n.submitted_at), state: "done" },
    review,
    last,
  ];
}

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

  if (!n) {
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
              title="Could not load this NGO"
              message={query.error?.message}
              onRetry={() => void query.refetch()}
            />
          )}
        </Panel>
      </>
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

  const required = n.documents.filter((d) => d.required);
  const checked = required.filter((d) => d.status === "verified").length;

  return (
    <>
      {back}
      <DecisionNotice message={notice} onClose={clear} />

      {actionError && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 16 }}
        >
          <CircleAlert size={18} strokeWidth={1.9} aria-hidden />
          {actionError}
        </div>
      )}

      <ReviewHero
        type="ngo"
        name={n.organization.name}
        meta={[
          n.organization.district,
          n.organization.province,
          n.organization.country,
        ]
          .filter(Boolean)
          .join(", ")}
        badges={
          <>
            <TypeChip type="ngo" />
            <StatusBadge group={n.group} label={n.status_label} />
          </>
        }
        steps={stepsOf(n)}
        actions={
          <>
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
          </>
        }
      >
        {n.status === "pending" &&
          "Start the review to check the documents. Uploading a certificate does not verify an NGO: check the registration against the issuing authority yourself."}
        {n.status === "under_review" &&
          "Check each document, then verify or reject the NGO. Both required documents must be verified before you can verify the NGO."}
        {n.status === "verified" && (
          <>
            <strong>{n.badge ?? "Verified by MomCare"}.</strong> Not a
            government verification.
          </>
        )}
        {(n.status === "rejected" || n.status === "suspended") && (
          <>
            {n.status_label}
            {n.status_reason && <>: {n.status_reason}</>}
          </>
        )}
        {inReview && missingRequired.length > 0 && (
          <span className={s.need}>
            Verify {missingRequired.map(docName).join(" and ")} to enable
            &ldquo;Verify NGO&rdquo;.
          </span>
        )}
      </ReviewHero>

      <Row split="side">
        <Stack>
          <Panel
            title="Documents"
            sub="A file opens through a short link that expires. Each one is recorded in the audit log."
            tools={
              required.length > 0 && (
                <span className={s.progress}>
                  <span aria-hidden>
                    <i
                      style={{ width: `${(checked / required.length) * 100}%` }}
                    />
                  </span>
                  {checked} of {required.length} required verified
                </span>
              )
            }
          >
            <ul className={s.docs}>
              {n.documents.map((d) => {
                const look = DOC_LOOK[d.status];
                return (
                  <li key={d.id}>
                    <span className="mc-dot" data-tone={look.tone}>
                      <look.Icon size={20} strokeWidth={1.9} aria-hidden />
                    </span>
                    <div className={s.docText}>
                      <p className={s.docName}>
                        <span>{d.type_label}</span>
                        <span className={look.cls}>{look.label}</span>
                        {d.required && <span className={s.req}>required</span>}
                      </p>
                      <p className={s.docMeta}>
                        {d.file_name} · {formatFileSize(d.size_bytes)}
                        {d.rejection_reason && (
                          <> · Reason: {d.rejection_reason}</>
                        )}
                      </p>
                    </div>
                    <div className={s.docActions}>
                      <SignedFileLink
                        label="View file"
                        load={async () =>
                          (await repo.ngoDocumentLink(id, d.id)).link
                        }
                      />
                      {inReview && d.status !== "verified" && (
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
                      {inReview && d.status !== "rejected" && (
                        <button
                          type="button"
                          className="mc-btn-ghost mc-btn-sm"
                          onClick={() => setRejectDoc(d.id)}
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Registration">
            <Facts
              columns={3}
              items={[
                { label: "Registration authority", value: n.legal.authority },
                { label: "Registration type", value: n.legal.type },
                {
                  label: "Registration number",
                  value: n.legal.registration_number,
                },
                {
                  label: "Registration date",
                  value: fmtDate(n.legal.registration_date),
                },
                {
                  label: "Expiry / renewal",
                  value: n.legal.expiry_date
                    ? fmtDate(n.legal.expiry_date)
                    : "None given",
                },
                { label: "NTN / tax number", value: n.legal.ntn },
              ]}
            />
          </Panel>

          <Panel title="Organization">
            <Facts
              columns={3}
              items={[
                { label: "Name", value: n.organization.name },
                { label: "Official email", value: n.organization.email },
                { label: "Official phone", value: n.organization.phone },
                { label: "Website", value: n.organization.website },
                { label: "Country", value: n.organization.country },
                { label: "Province", value: n.organization.province },
                { label: "District", value: n.organization.district },
                { label: "Address", value: n.organization.address },
                {
                  label: "Areas of operation",
                  value: n.service_areas.map((a) => a.label).join("; "),
                },
                { label: "Submitted", value: fmtDate(n.submitted_at) },
                {
                  label: "Declaration accepted",
                  value: fmtDateTime(n.declaration_accepted_at),
                },
              ]}
            />
          </Panel>
        </Stack>

        <Stack>
          <Panel title="Authorized representative">
            <PersonWho
              id={n.id}
              size={58}
              name={n.representative.name}
              sub={n.representative.designation}
            />
            <div style={{ height: 18 }} />
            <Facts
              columns={1}
              items={[
                {
                  label: "National ID",
                  value: (
                    <span className={s.nationalId}>
                      <span>
                        {showId
                          ? n.representative.national_id
                          : maskNationalId(n.representative.national_id)}
                      </span>
                      <button
                        type="button"
                        className="mc-iconbtn"
                        onClick={() => setShowId((v) => !v)}
                        aria-label={
                          showId ? "Hide national ID" : "Show national ID"
                        }
                      >
                        {showId ? (
                          <EyeOff size={17} strokeWidth={1.9} aria-hidden />
                        ) : (
                          <Eye size={17} strokeWidth={1.9} aria-hidden />
                        )}
                      </button>
                    </span>
                  ),
                },
                { label: "Email", value: n.representative.email },
                { label: "Phone", value: n.representative.phone },
              ]}
            />
          </Panel>

          {n.admin_user && (
            <Panel title="NGO account">
              <Facts
                columns={1}
                items={[
                  { label: "Administrator", value: n.admin_user.email },
                  {
                    label: "Password",
                    value: n.admin_user.requires_password_reset
                      ? "Not set yet: the invitation has not been used"
                      : "Set by the administrator",
                  },
                ]}
              />
            </Panel>
          )}

          {n.info_requests.length > 0 && (
            <Panel title="Information requests" count={n.info_requests.length}>
              <ol className={history.line}>
                {n.info_requests.map((r) => (
                  <li key={r.id}>
                    <span className="mc-dot" data-tone="soft">
                      <MessageCircleQuestion
                        size={17}
                        strokeWidth={2}
                        aria-hidden
                      />
                    </span>
                    <div className={history.text}>
                      <p className={history.title}>{r.message}</p>
                      <p className={history.meta}>
                        {fmtDateTime(r.at)}
                        {r.requested_by_email && <> · {r.requested_by_email}</>}
                        {emailLabel(r.email_status) && (
                          <> · {emailLabel(r.email_status)}</>
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          )}
        </Stack>
      </Row>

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
