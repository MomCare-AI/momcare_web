"use client";

import { useState } from "react";
import { GraduationCap, Plus, ShieldCheck } from "lucide-react";

import { useNgoMembers } from "../../account/hooks";
import {
  ErrorNote,
  InfoNote,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "../../components/ui";
import {
  Card,
  Empty,
  EmptyRow,
  Facts,
  Figures,
  FormCard,
  Item,
  Person,
  TableCard,
  useSteps,
} from "../../components/blocks";
import { TableRowsSkeleton } from "../../components/NgoSkeletons";
import { ReasonForm } from "../../components/ReasonForm";
import { expiryBars } from "../numbers";
import { Face } from "@/shared/faces/Face";
import { HubAside } from "@/shared/ui/HubAside";
import { AxisBars } from "@/shared/ui/charts";
import { useCrew } from "../../fleet/hooks";
import { dayString } from "../../outreach/dates";
import { useNgoSession } from "../../hooks/useNgoSession";
import { formatDay } from "@/shared/lib/zoned";
import { useTraining, useTrainingMutations } from "../hooks";
import type { TrainingFilters, TrainingRecord, TrainingStatus } from "../types";
import type { CrewMember } from "../../fleet/types";
import { SelectField } from "@/shared/ui/SelectField";

interface RecordForm {
  /** `crew:<id>` or `user:<id>`; empty until chosen. */
  holder: string;
  course: string;
  provider: string;
  certificate_number: string;
  completed_on: string;
  expires_on: string;
  note: string;
}

const BLANK: RecordForm = {
  holder: "",
  course: "",
  provider: "",
  certificate_number: "",
  completed_on: "",
  expires_on: "",
  note: "",
};

const STATUS_LABEL: Record<TrainingStatus, string> = {
  valid: "Valid",
  expiring: "Expiring soon",
  expired: "Expired",
  no_expiry: "No expiry",
};
const STATUS_TONE: Record<TrainingStatus, "green" | "amber" | "red" | "slate"> =
  {
    valid: "green",
    expiring: "amber",
    expired: "red",
    no_expiry: "slate",
  };

const STATUS_FILTERS: { value: TrainingFilters["status"]; label: string }[] = [
  { value: "", label: "Every status" },
  { value: "needs_renewal", label: "Needs renewing (expired or expiring)" },
  { value: "valid", label: "Valid" },
  { value: "expiring", label: "Expiring soon" },
  { value: "expired", label: "Expired" },
  { value: "no_expiry", label: "No expiry" },
];

function expiryText(r: TrainingRecord) {
  if (!r.expires_on) return "Does not expire";
  const on = formatDay(r.expires_on);
  if (r.days_to_expiry === null) return on;
  if (r.days_to_expiry < 0) return `${on} (${-r.days_to_expiry} days ago)`;
  if (r.days_to_expiry === 0) return `${on} (today)`;
  return `${on} (in ${r.days_to_expiry} days)`;
}

export function TrainingTab() {
  const [filters, setFilters] = useState<TrainingFilters>({
    status: "",
    active: "true",
  });
  const list = useTraining(filters);
  const crew = useCrew();
  const members = useNgoMembers();
  const session = useNgoSession();
  const { create, update, verify, withdraw } = useTrainingMutations();
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<RecordForm>(BLANK);
  const [withdrawing, setWithdrawing] = useState<string | null>(null);
  const today = dayString(new Date());

  const close = () => {
    setEditing(null);
    setForm(BLANK);
  };
  const edit = (r: TrainingRecord) => {
    setForm({
      holder: `${r.holder.kind === "user" ? "user" : "crew"}:${r.holder.id}`,
      course: r.course,
      provider: r.provider,
      certificate_number: r.certificate_number,
      completed_on: r.completed_on,
      expires_on: r.expires_on ?? "",
      note: r.note,
    });
    setEditing(r.id);
  };
  const steps = useSteps(list.data);
  const saving = create.isPending || update.isPending;

  // The person who holds a certificate never verifies it (the server refuses).
  const holderUserId = (r: TrainingRecord) =>
    r.holder.kind === "user"
      ? r.holder.id
      : (crew.data?.find((c) => c.id === r.holder.id)?.user?.id ?? null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const what = {
      course: form.course.trim(),
      provider: form.provider.trim(),
      certificate_number: form.certificate_number.trim(),
      completed_on: form.completed_on,
      expires_on: form.expires_on || null,
      note: form.note.trim(),
    };
    if (editing === "new") {
      const [kind, id] = form.holder.split(":");
      create.mutate(
        {
          crew_member: kind === "crew" ? id : null,
          user: kind === "user" ? id : null,
          ...what,
        },
        { onSuccess: close }
      );
    } else if (editing) {
      update.mutate({ id: editing, input: what }, { onSuccess: close });
    }
  };

  return (
    <>
      {editing === null && (
        <HubAside>
          <button
            type="button"
            className={btnPrimary}
            onClick={() => {
              setForm(BLANK);
              setEditing("new");
            }}
          >
            <Plus size={17} strokeWidth={1.9} aria-hidden />
            Add a record
          </button>
        </HubAside>
      )}

      {editing !== null && (
        <FormCard
          icon={GraduationCap}
          title={editing === "new" ? "Add a training record" : "Edit record"}
          text="A colleague checks the certificate after you save it."
          onSubmit={submit}
        >
          <label className="ngo-field ngo-wide">
            Who holds it
            <SelectField
              required
              disabled={editing !== "new"}
              value={form.holder}
              onChange={(e) => setForm({ ...form, holder: e.target.value })}
              className={field}
            >
              <option value="">Choose…</option>
              <optgroup label="Crew members">
                {crew.data
                  ?.filter((m) => m.is_active || `crew:${m.id}` === form.holder)
                  .map((m) => (
                    <option key={m.id} value={`crew:${m.id}`}>
                      {m.name}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Team accounts">
                {members.data
                  ?.filter((m) => m.is_active || `user:${m.id}` === form.holder)
                  .map((m) => (
                    <option key={m.id} value={`user:${m.id}`}>
                      {`${m.first_name} ${m.last_name}`.trim() || m.email}
                    </option>
                  ))}
              </optgroup>
            </SelectField>
          </label>
          <label className="ngo-field ngo-wide">
            Course
            <input
              required
              maxLength={150}
              value={form.course}
              onChange={(e) => setForm({ ...form, course: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            Given by (optional)
            <input
              maxLength={150}
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            Certificate number (optional)
            <input
              maxLength={60}
              value={form.certificate_number}
              onChange={(e) =>
                setForm({ ...form, certificate_number: e.target.value })
              }
              className={field}
            />
          </label>
          <label className="ngo-field">
            Completed on
            <input
              required
              type="date"
              max={today}
              value={form.completed_on}
              onChange={(e) =>
                setForm({ ...form, completed_on: e.target.value })
              }
              className={field}
            />
          </label>
          <label className="ngo-field">
            Expires on (leave empty if it does not expire)
            <input
              type="date"
              min={form.completed_on || undefined}
              value={form.expires_on}
              onChange={(e) => setForm({ ...form, expires_on: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field ngo-wide">
            Note (optional)
            <input
              maxLength={500}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className={field}
            />
          </label>
          {editing !== "new" && (
            <p className="ngo-hint ngo-wide">
              Changing the course, dates or certificate number clears the
              verification, so someone checks the new details.
            </p>
          )}
          <div className="ngo-wide ngo-stackgap">
            <ErrorNote error={create.error ?? update.error} />
            <div className="ngo-actions">
              <button type="submit" className={btnPrimary} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </button>
              <button type="button" className={btnGhost} onClick={close}>
                Cancel
              </button>
            </div>
          </div>
        </FormCard>
      )}

      <ErrorNote error={list.error ?? verify.error} />

      {!!list.data?.length && filters.active === "true" && (
        <Overview records={list.data} crew={crew.data} />
      )}

      <TableCard
        title="Certificates"
        count={list.data?.length}
        more={steps.more}
        tools={
          <>
            <div className="ngo-select" data-wide="true">
              <SelectField
                aria-label="Filter by status"
                value={filters.status}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    status: e.target.value as TrainingFilters["status"],
                  })
                }
                className={field}
              >
                {STATUS_FILTERS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="ngo-select">
              <SelectField
                aria-label="Filter by state"
                disabled={filters.status === "needs_renewal"}
                value={filters.active}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    active: e.target.value as TrainingFilters["active"],
                  })
                }
                className={field}
              >
                <option value="true">In use</option>
                <option value="false">Withdrawn</option>
              </SelectField>
            </div>
          </>
        }
      >
        <thead>
          <tr>
            <th>Holder</th>
            <th>Course</th>
            <th>Completed</th>
            <th>Expires</th>
            <th>Checked</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {list.isLoading && <TableRowsSkeleton cols={6} rows={5} />}
          {list.data?.length === 0 && (
            <EmptyRow cols={6} icon={GraduationCap} title="No records match." />
          )}
          {steps.rows?.map((r) => (
            <tr key={r.id}>
              <td className="mc-dtable-primary">
                <Person
                  staff
                  id={holderUserId(r) ?? r.holder.id}
                  name={r.holder.name}
                />
              </td>
              <td>
                {r.course}
                <span className="ngo-item-sub">
                  {[r.provider, r.certificate_number]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </td>
              <td>{formatDay(r.completed_on)}</td>
              <td>
                <Pill tone={STATUS_TONE[r.status]}>
                  {STATUS_LABEL[r.status]}
                </Pill>
                <span className="ngo-item-sub">{expiryText(r)}</span>
              </td>
              <td>
                {r.verified ? (
                  <span>Checked by {r.verified_by?.name ?? "a colleague"}</span>
                ) : (
                  <span className="ngo-hint">Not checked yet</span>
                )}
              </td>
              <td>
                {!r.is_active ? (
                  <span className="ngo-hint">
                    Withdrawn
                    {r.withdrawn_reason ? `: ${r.withdrawn_reason}` : ""}
                  </span>
                ) : withdrawing === r.id ? (
                  <ReasonForm
                    label="Why is it withdrawn?"
                    back="Back"
                    busy={withdraw.isPending}
                    error={withdraw.error}
                    onBack={() => setWithdrawing(null)}
                    onConfirm={(reason) =>
                      withdraw.mutate(
                        { id: r.id, reason },
                        { onSuccess: () => setWithdrawing(null) }
                      )
                    }
                  />
                ) : (
                  <div className="ngo-actions" data-nowrap>
                    {!r.verified &&
                      session &&
                      (holderUserId(r) === session.userId ? (
                        <span className="ngo-hint">
                          A colleague checks your certificate
                        </span>
                      ) : (
                        <button
                          type="button"
                          className={btnSmall}
                          aria-label={`Mark ${r.course} of ${r.holder.name} as checked`}
                          disabled={verify.isPending}
                          onClick={() => verify.mutate(r.id)}
                        >
                          Mark as checked
                        </button>
                      ))}
                    <button
                      type="button"
                      className={btnSmall}
                      aria-label={`Edit ${r.course} of ${r.holder.name}`}
                      onClick={() => edit(r)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={btnSmallDanger}
                      aria-label={`Withdraw ${r.course} of ${r.holder.name}`}
                      onClick={() => setWithdrawing(r.id)}
                    >
                      Withdraw
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </TableCard>
      {filters.status === "needs_renewal" && (
        <InfoNote>
          Certificates already expired are listed with those expiring soon,
          because they need renewing most.
        </InfoNote>
      )}
    </>
  );
}

/** `ran out 3 days ago`, `runs out in 10 days`, `runs out today`. */
function runsOut(days: number) {
  if (days === 0) return "runs out today";
  const n = Math.abs(days);
  const words = `${n} day${n === 1 ? "" : "s"}`;
  return days < 0 ? `ran out ${words} ago` : `runs out in ${words}`;
}

/** When certificates run out, and whose come first. */
function Overview({
  records,
  crew,
}: {
  records: TrainingRecord[];
  crew?: CrewMember[];
}) {
  const renew = records
    .filter((r) => r.status === "expired" || r.status === "expiring")
    .sort((a, b) => (a.days_to_expiry ?? 0) - (b.days_to_expiry ?? 0));
  return (
    <div className="ngo-split">
      <Card title="When they run out">
        <div className="ngo-plot">
          <Figures
            items={[
              { label: "certificates", value: records.length },
              {
                label: "already out of date",
                value: records.filter((r) => r.status === "expired").length,
              },
              {
                label: "not checked yet",
                value: records.filter((r) => !r.verified).length,
              },
            ]}
          />
          <AxisBars
            label="When certificates run out"
            yLabel="Certificates"
            xLabel="Time left"
            height={214}
            bars={expiryBars(records)}
            series={[
              { key: "expired", label: STATUS_LABEL.expired, tone: "high" },
              { key: "expiring", label: STATUS_LABEL.expiring, tone: "medium" },
              { key: "valid", label: "In date", tone: "main" },
            ]}
          />
        </div>
      </Card>
      <Card title="Renew first" count={renew.length || undefined}>
        {renew.length === 0 ? (
          <Empty
            icon={ShieldCheck}
            tone="lime"
            title="Nothing to renew"
            text="No certificate in this list has run out or is about to."
          />
        ) : (
          <ul className="ngo-list ngo-scroll">
            {renew.map((r) => (
              <Item
                key={r.id}
                lead={
                  <Face id={r.holder.id} kind="staff" size={40} palette="ngo" />
                }
                title={`${r.holder.name}'s certificate`}
                sub={`${r.course}, ${runsOut(r.days_to_expiry ?? 0)}`}
                end={
                  <Pill tone={STATUS_TONE[r.status]}>
                    {r.status === "expired" ? "Out" : "Soon"}
                  </Pill>
                }
              />
            ))}
          </ul>
        )}
        <div className="ngo-card-foot">
          <Facts
            items={[
              {
                label: "Crew with none in this list",
                value: crew
                  ? crew.filter(
                      (c) =>
                        !records.some(
                          (r) =>
                            r.holder.kind === "crew_member" &&
                            r.holder.id === c.id
                        )
                    ).length
                  : "Not known",
              },
              {
                label: "Checked by a colleague",
                value: records.filter((r) => r.verified).length,
              },
            ]}
          />
        </div>
      </Card>
    </div>
  );
}
