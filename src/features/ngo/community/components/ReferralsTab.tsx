"use client";

import { Fragment, useState } from "react";
import { Hospital, Send } from "lucide-react";

import {
  Card,
  Choices,
  EmptyRow,
  Figures,
  FormCard,
  Person,
  TableCard,
  When,
  useSteps,
} from "../../components/blocks";
import { TableRowsSkeleton } from "../../components/NgoSkeletons";
import { RANGE_AXIS, barsOverTime } from "../../components/overTime";
import { dayTime } from "../../components/when";
import { HubAside } from "@/shared/ui/HubAside";
import { Loader } from "@/shared/ui/Loader";
import { AxisBars, RankBars, type ChartTone } from "@/shared/ui/charts";

import {
  ErrorNote,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "../../components/ui";
import {
  CANCEL_REASONS,
  CONSENT_TEXT_VERSION,
  METHOD_LABEL,
  URGENCY_LABEL,
  memberName,
} from "../constants";
import {
  useCommunityMembers,
  useReferral,
  useReferralHospitals,
  useReferralMutations,
  useReferrals,
} from "../hooks";
import type {
  Referral,
  ReferralPrefill,
  ReferralStatus,
  Urgency,
} from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const TONE: Record<
  ReferralStatus,
  "teal" | "green" | "amber" | "slate" | "red"
> = {
  sent: "teal",
  received: "teal",
  contacted: "teal",
  enrolled: "green",
  not_enrolled: "amber",
  did_not_attend: "amber",
  closed: "slate",
  cancelled: "slate",
};
const URGENCY_TONE: Record<Urgency, "red" | "amber" | "slate"> = {
  emergency: "red",
  urgent: "amber",
  routine: "slate",
};
const STATUSES: [string, string][] = [
  ["", "Any status"],
  ["sent", "Sent"],
  ["received", "Received by the hospital"],
  ["contacted", "The hospital contacted her"],
  ["enrolled", "Enrolled"],
  ["not_enrolled", "Not enrolled"],
  ["did_not_attend", "Did not attend"],
  ["closed", "Closed by the hospital"],
  ["cancelled", "Cancelled"],
];
const URGENCIES = ["emergency", "urgent", "routine"] as const;
const URGENCY_BAR: Record<Urgency, ChartTone> = {
  emergency: "high",
  urgent: "medium",
  routine: "main",
};
/** The chart's bars: the same statuses in fewer words, in the order they come. */
const STEPS: [ReferralStatus, string][] = [
  ["sent", "Sent"],
  ["received", "Received"],
  ["contacted", "Contacted"],
  ["enrolled", "Enrolled"],
  ["not_enrolled", "Not enrolled"],
  ["did_not_attend", "Did not attend"],
  ["closed", "Closed"],
  ["cancelled", "Cancelled"],
];
const CANCELLABLE: ReferralStatus[] = ["sent", "received"];

function Events({ id }: { id: string }) {
  const { data, isLoading, error } = useReferral(id);
  if (isLoading)
    return <Loader kind="chat" size="sm" label="Loading the history" />;
  if (error) return <ErrorNote error={error} />;
  if (!data) return null;
  return (
    <div className="mc-dtable-detail-inner">
      <p className="ngo-text">{data.outcome}</p>
      {data.note && <p className="ngo-text">Your note: {data.note}</p>}
      <ol className="ngo-trail">
        {data.events?.map((e, i) => (
          <li key={i}>
            <span className="ngo-item-title">
              {e.label}
              {e.reason_label ? `: ${e.reason_label}` : ""}
              {e.by ? ` (${e.by})` : ""}
            </span>
            <span className="ngo-item-sub">{dayTime(e.at)}</span>
          </li>
        ))}
      </ol>
      <p className="ngo-hint">
        The hospital shares only a status and a reason category back. Nothing
        clinical comes back to you.
      </p>
    </div>
  );
}

export function NewReferral({
  onDone,
  prefill,
}: {
  onDone: () => void;
  /** A screening's suggestion: her, the urgency and the note are set, not typed. */
  prefill?: ReferralPrefill;
}) {
  const members = useCommunityMembers({
    search: "",
    status: "active",
    worker: "",
  });
  const [search, setSearch] = useState("");
  const hospitals = useReferralHospitals(search, true);
  const { create } = useReferralMutations();
  const [form, setForm] = useState({
    member: prefill?.member ?? "",
    hospital: "",
    location: "",
    urgency: (prefill?.urgency ?? "routine") as Urgency,
    note: prefill?.note ?? "",
    method: "verbal" as "verbal" | "signed" | "thumbprint",
    acknowledged: false,
  });
  const hospital = hospitals.data?.find((h) => h.id === form.hospital);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate(
      {
        member: form.member,
        ...(prefill ? { screening: prefill.screening } : {}),
        to_organization: form.hospital,
        to_location: form.location || null,
        urgency: form.urgency,
        note: form.note.trim(),
        consent: {
          acknowledged: true,
          method: form.method,
          text_version: CONSENT_TEXT_VERSION,
        },
      },
      { onSuccess: onDone }
    );
  };

  return (
    <FormCard
      icon={Hospital}
      title="Send a woman to a hospital"
      text="The hospital gets her name, phone, area and your screening, only with her agreement."
      onSubmit={submit}
    >
      <label className="ngo-field ngo-wide">
        Woman
        <SelectField
          required
          disabled={Boolean(prefill)}
          value={form.member}
          onChange={(e) => setForm({ ...form, member: e.target.value })}
          className={field}
        >
          <option value="">Choose a woman</option>
          {members.data
            ?.filter((m) => !m.deidentified)
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.area.village ? `, ${m.area.village}` : ""}
              </option>
            ))}
        </SelectField>
      </label>
      <label className="ngo-field">
        Find a hospital
        <input
          maxLength={100}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name or city"
          className={field}
        />
      </label>
      <label className="ngo-field">
        Hospital
        <SelectField
          required
          value={form.hospital}
          onChange={(e) =>
            setForm({ ...form, hospital: e.target.value, location: "" })
          }
          className={field}
        >
          <option value="">Choose a hospital</option>
          {hospitals.data?.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
              {h.city ? ` (${h.city})` : ""}
            </option>
          ))}
        </SelectField>
      </label>
      {hospital && hospital.locations.length > 0 && (
        <label className="ngo-field">
          Branch (optional)
          <SelectField
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className={field}
          >
            <option value="">Any branch</option>
            {hospital.locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </SelectField>
        </label>
      )}
      <label className="ngo-field">
        How urgent
        <SelectField
          value={form.urgency}
          onChange={(e) =>
            setForm({ ...form, urgency: e.target.value as Urgency })
          }
          className={field}
        >
          {(Object.keys(URGENCY_LABEL) as Urgency[]).map((u) => (
            <option key={u} value={u}>
              {URGENCY_LABEL[u]}
            </option>
          ))}
        </SelectField>
      </label>
      <label className="ngo-field ngo-wide">
        Note for the hospital (optional)
        <input
          value={form.note}
          maxLength={1000}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          className={field}
        />
      </label>
      <label className="ngo-field">
        How she agreed
        <SelectField
          value={form.method}
          onChange={(e) =>
            setForm({
              ...form,
              method: e.target.value as typeof form.method,
            })
          }
          className={field}
        >
          {(Object.keys(METHOD_LABEL) as (keyof typeof METHOD_LABEL)[]).map(
            (m) => (
              <option key={m} value={m}>
                {METHOD_LABEL[m]}
              </option>
            )
          )}
        </SelectField>
      </label>
      <label className="ngo-check ngo-wide" data-top="true">
        <input
          type="checkbox"
          checked={form.acknowledged}
          onChange={(e) => setForm({ ...form, acknowledged: e.target.checked })}
        />
        She knows her name, phone, area and any screening you took will be sent
        to this hospital, and she agrees to this referral.
      </label>
      <div className="ngo-wide ngo-stackgap">
        <ErrorNote error={create.error} />
        <div className="ngo-actions">
          <button
            type="submit"
            className={btnPrimary}
            disabled={create.isPending || !form.acknowledged}
          >
            {create.isPending ? "Sending…" : "Send referral"}
          </button>
          <button type="button" className={btnGhost} onClick={onDone}>
            Cancel
          </button>
        </div>
      </div>
    </FormCard>
  );
}

export function ReferralsTab() {
  const [status, setStatus] = useState("");
  const [urgency, setUrgency] = useState("");
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<Referral | null>(null);
  const [reason, setReason] = useState("sent_in_error");
  const list = useReferrals(status, urgency);
  const { cancel } = useReferralMutations();

  const steps = useSteps(list.data);

  return (
    <>
      <HubAside>
        {!creating && (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => setCreating(true)}
          >
            <Send size={16} strokeWidth={1.9} aria-hidden />
            New referral
          </button>
        )}
      </HubAside>

      {creating && <NewReferral onDone={() => setCreating(false)} />}

      <ErrorNote error={list.error ?? cancel.error} />

      {!list.error && list.data?.length !== 0 && <Overview rows={list.data} />}

      <TableCard
        title="Referrals"
        count={list.data?.length}
        more={steps.more}
        tools={
          <>
            <div className="ngo-select">
              <SelectField
                aria-label="Filter by status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={field}
              >
                {STATUSES.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="ngo-select">
              <SelectField
                aria-label="Filter by urgency"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className={field}
              >
                <option value="">Any urgency</option>
                <option value="emergency">Emergency</option>
                <option value="urgent">Urgent</option>
                <option value="routine">Routine</option>
              </SelectField>
            </div>
          </>
        }
      >
        <thead>
          <tr>
            <th>Woman</th>
            <th>Hospital</th>
            <th>Urgency</th>
            <th>Status</th>
            <th>Sent</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {list.isLoading && <TableRowsSkeleton cols={6} rows={5} />}
          {list.data?.length === 0 && (
            <EmptyRow
              cols={6}
              icon={Send}
              title="No referrals match."
              text="A referral sends a woman from your register to a hospital."
            />
          )}
          {steps.rows?.map((r) => (
            <Fragment key={r.id}>
              <tr>
                <td>
                  <Person
                    id={r.member.id}
                    name={memberName(r.member)}
                    withheld={r.member.deidentified}
                  />
                </td>
                <td>
                  {r.hospital.name}
                  {r.location ? ` · ${r.location.name}` : ""}
                </td>
                <td>
                  <Pill tone={URGENCY_TONE[r.urgency]}>
                    {URGENCY_LABEL[r.urgency]}
                  </Pill>
                </td>
                <td>
                  <Pill tone={TONE[r.status]}>{r.status_label}</Pill>
                </td>
                <td>
                  <When iso={r.sent_at} />
                </td>
                <td>
                  <div className="ngo-actions">
                    <button
                      type="button"
                      className={btnSmall}
                      aria-expanded={open === r.id}
                      onClick={() => setOpen(open === r.id ? null : r.id)}
                    >
                      {open === r.id ? "Hide" : "History"}
                    </button>
                    {CANCELLABLE.includes(r.status) &&
                      cancelling?.id !== r.id && (
                        <button
                          type="button"
                          className={btnSmallDanger}
                          onClick={() => {
                            setCancelling(r);
                            setReason("sent_in_error");
                          }}
                        >
                          Cancel
                        </button>
                      )}
                  </div>
                  {cancelling?.id === r.id && (
                    <form
                      className="ngo-rowform ngo-gaptop"
                      onSubmit={(e) => {
                        e.preventDefault();
                        cancel.mutate(
                          { id: r.id, reason },
                          { onSuccess: () => setCancelling(null) }
                        );
                      }}
                    >
                      <label className="ngo-field">
                        Why cancel?
                        <SelectField
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          className={field}
                        >
                          {CANCEL_REASONS.map(([v, l]) => (
                            <option key={v} value={v}>
                              {l}
                            </option>
                          ))}
                        </SelectField>
                      </label>
                      <div className="ngo-actions">
                        <button
                          type="submit"
                          className={btnSmallDanger}
                          disabled={cancel.isPending}
                        >
                          Confirm cancel
                        </button>
                        <button
                          type="button"
                          className={btnSmall}
                          onClick={() => setCancelling(null)}
                        >
                          Back
                        </button>
                      </div>
                    </form>
                  )}
                </td>
              </tr>
              {open === r.id && (
                <tr className="mc-dtable-detail">
                  <td colSpan={6}>
                    <Events id={r.id} />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </TableCard>
    </>
  );
}

/** Where each referral got to, and which hospitals they went to. */
function Overview({ rows }: { rows: Referral[] | undefined }) {
  const [by, setBy] = useState<"step" | "month">("step");
  if (!rows)
    return (
      <Card title="Where they got to">
        <Loader kind="report" size="sm" label="Loading" />
      </Card>
    );
  const count = (...s: ReferralStatus[]) =>
    rows.filter((r) => s.includes(r.status)).length;
  const hospitals = [...new Map(rows.map((r) => [r.hospital.id, r.hospital]))]
    .map(([id, h]) => ({
      key: id,
      label: h.name,
      value: rows.filter((r) => r.hospital.id === id).length,
    }))
    .sort((a, b) => b.value - a.value);
  return (
    <div className="ngo-split">
      <Card
        title={by === "step" ? "Where they got to" : "Referrals by month"}
        tools={
          <Choices
            size="sm"
            label="Count the referrals by"
            value={by}
            onChange={setBy}
            options={[
              { value: "step", label: "Status" },
              { value: "month", label: "Month" },
            ]}
          />
        }
      >
        <div className="ngo-plot">
          <Figures
            items={[
              { label: "referrals", value: rows.length },
              {
                label: "still with the hospital",
                value: count("sent", "received", "contacted"),
              },
              { label: "enrolled there", value: count("enrolled") },
            ]}
          />
          <AxisBars
            label={
              by === "step" ? "Referrals by status" : "Referrals sent by month"
            }
            yLabel="Referrals"
            xLabel={by === "step" ? "Status now" : RANGE_AXIS["12m"]}
            height={232}
            series={URGENCIES.map((u) => ({
              key: u,
              label: URGENCY_LABEL[u],
              tone: URGENCY_BAR[u],
            }))}
            bars={
              by === "month"
                ? barsOverTime(
                    rows,
                    "12m",
                    URGENCIES,
                    (r) => r.sent_at,
                    (r) => r.urgency
                  )
                : STEPS.map(([key, label]) => ({
                    key,
                    label,
                    parts: URGENCIES.map((u) => ({
                      key: u,
                      value: rows.filter(
                        (r) => r.status === key && r.urgency === u
                      ).length,
                    })),
                  }))
            }
          />
        </div>
      </Card>
      <Card title="Hospitals you sent them to">
        <RankBars items={hospitals.slice(0, 5)} />
        {hospitals.length > 5 && (
          <p className="ngo-hint ngo-card-foot">
            And {hospitals.length - 5} more in the list below.
          </p>
        )}
      </Card>
    </div>
  );
}
