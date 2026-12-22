"use client";

import { useState } from "react";
import { Hospital, LockKeyhole, Pencil } from "lucide-react";

import { AdminAreaPicker } from "@/features/geo/components/AdminAreaPicker";
import { useNgoMembers } from "../../account/hooks";
import { DayLeaf, Dot, Facts, Item } from "../../components/blocks";
import { Drawer, DrawerPart } from "../../components/Drawer";
import { day } from "../../components/when";
import { monthWord } from "../numbers";
import { Face } from "@/shared/faces/Face";
import { Loader } from "@/shared/ui/Loader";
import {
  ErrorNote,
  InfoNote,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  field,
} from "../../components/ui";
import {
  CONSENT_TEXT_VERSION,
  METHOD_LABEL,
  PURPOSE_LABEL,
  memberName,
} from "../constants";
import { useCommunityMember, useMemberMutations } from "../hooks";
import type {
  ConsentPurpose,
  ConsentStatus,
  MemberDetail,
  MemberEdit,
} from "../types";
import { todayInput } from "@/shared/lib/inputDates";
import { SelectField } from "@/shared/ui/SelectField";

const CONSENT_TONE: Record<ConsentStatus, "green" | "red" | "slate"> = {
  granted: "green",
  withdrawn: "red",
  not_asked: "slate",
};
const CONSENT_TEXT: Record<ConsentStatus, string> = {
  granted: "Agreed",
  withdrawn: "Withdrawn",
  not_asked: "Not asked",
};

interface Form {
  name: string;
  phone: string;
  village: string;
  age_years: string;
  date_of_birth: string;
  expected_delivery_month: string;
  admin1: number | null;
  admin2: number | null;
}

function toForm(m: MemberDetail): Form {
  return {
    name: m.name,
    phone: m.phone,
    village: m.area.village,
    age_years: m.age_years?.toString() ?? "",
    date_of_birth: m.date_of_birth ?? "",
    expected_delivery_month: m.expected_delivery_month ?? "",
    admin1: m.area.admin1?.id ?? null,
    admin2: m.area.admin2?.id ?? null,
  };
}

function toEdit(f: Form, country: string): MemberEdit {
  return {
    name: f.name.trim(),
    phone: f.phone.trim(),
    village: f.village.trim(),
    age_years: f.age_years.trim() ? Number(f.age_years) : null,
    date_of_birth: f.date_of_birth || null,
    expected_delivery_month: f.expected_delivery_month || null,
    country_code: country,
    admin1: f.admin1,
    admin2: f.admin2,
  };
}

function Detail({ member }: { member: MemberDetail }) {
  const team = useNgoMembers();
  const { update, assign, consent } = useMemberMutations();
  const [form, setForm] = useState<Form | null>(null);
  const [change, setChange] = useState<{
    purpose: ConsentPurpose;
    status: "granted" | "withdrawn";
    method: "verbal" | "signed" | "thumbprint";
    confirmed: boolean;
  } | null>(null);
  const gone = member.deidentified;

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    update.mutate(
      {
        id: member.id,
        edit: toEdit(form, member.area.country_code),
        base: member.updated_at,
      },
      { onSuccess: () => setForm(null) }
    );
  };

  const saveConsent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!change) return;
    consent.mutate(
      {
        id: member.id,
        purpose: change.purpose,
        status: change.status,
        method: change.method,
        text_version: CONSENT_TEXT_VERSION,
      },
      { onSuccess: () => setChange(null) }
    );
  };

  const wipes =
    change?.purpose === "community_outreach" && change.status === "withdrawn";

  return (
    <>
      {gone && (
        <InfoNote>
          She withdrew her consent, so her details were removed. Only counts are
          kept.
        </InfoNote>
      )}

      <DrawerPart
        title="Details"
        aside={
          !gone &&
          form === null && (
            <button
              type="button"
              className={btnSmall}
              onClick={() => setForm(toForm(member))}
            >
              <Pencil size={15} strokeWidth={1.9} aria-hidden />
              Edit details
            </button>
          )
        }
      >
        {/* Never once she is de-identified (review batch 46): the drawer is keyed
            by her id, so the edit form outlived the reload and its inputs still
            held her old name and phone. */}
        {form && !gone ? (
          <form onSubmit={saveEdit} className="ngo-form">
            <label className="ngo-field ngo-wide">
              Name
              <input
                maxLength={60}
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={field}
              />
            </label>
            <label className="ngo-field">
              Phone
              <input
                maxLength={20}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={field}
              />
            </label>
            <label className="ngo-field">
              Village or street
              <input
                maxLength={80}
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className={field}
              />
            </label>
            <label className="ngo-field">
              Age
              <input
                type="number"
                min={0}
                value={form.age_years}
                onChange={(e) =>
                  setForm({ ...form, age_years: e.target.value })
                }
                className={field}
              />
            </label>
            <label className="ngo-field">
              Date of birth
              <input
                type="date"
                value={form.date_of_birth}
                max={todayInput()}
                onChange={(e) =>
                  setForm({ ...form, date_of_birth: e.target.value })
                }
                className={field}
              />
            </label>
            <label className="ngo-field ngo-wide">
              Month the baby is due
              <input
                type="month"
                value={form.expected_delivery_month}
                onChange={(e) =>
                  setForm({
                    ...form,
                    expected_delivery_month: e.target.value,
                  })
                }
                className={field}
              />
            </label>
            <div className="ngo-wide">
              <AdminAreaPicker
                country={member.area.country_code}
                idPrefix="member"
                value={{ admin1: form.admin1, admin2: form.admin2 }}
                onChange={(a) =>
                  setForm({ ...form, admin1: a.admin1, admin2: a.admin2 })
                }
              />
            </div>
            <div className="ngo-wide ngo-stackgap">
              <ErrorNote error={update.error} />
              <div className="ngo-actions">
                <button
                  type="submit"
                  className={btnPrimary}
                  disabled={update.isPending}
                >
                  {update.isPending ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => setForm(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        ) : (
          <Facts
            items={[
              { label: "Phone", value: member.phone || "—" },
              {
                label: "Area",
                value:
                  [
                    member.area.village,
                    member.area.admin2?.name,
                    member.area.admin1?.name,
                  ]
                    .filter(Boolean)
                    .join(", ") || "—",
              },
              { label: "Age", value: member.age_years ?? "—" },
              {
                label: "Date of birth",
                value: day(member.date_of_birth) || "—",
              },
              {
                label: "Baby due",
                value: member.expected_delivery_month
                  ? monthWord(member.expected_delivery_month)
                  : "—",
              },
              {
                label: "Home location",
                value: member.home_location
                  ? `${member.home_location.latitude}, ${member.home_location.longitude}`
                  : "Not kept",
              },
              {
                label: "Her app",
                value: member.app_linked ? "Linked" : "Not linked",
              },
            ]}
          />
        )}
      </DrawerPart>

      <DrawerPart title="Looked after by">
        <SelectField
          aria-label="Assigned to"
          disabled={gone || assign.isPending}
          value={member.assigned_worker?.id ?? ""}
          onChange={(e) =>
            assign.mutate({ id: member.id, worker: e.target.value || null })
          }
          className={field}
        >
          <option value="">Nobody yet</option>
          {team.data
            ?.filter((t) => t.is_active)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {`${t.first_name} ${t.last_name}`.trim() || t.email}
              </option>
            ))}
        </SelectField>
        <ErrorNote error={assign.error} />
      </DrawerPart>

      <DrawerPart title="Her consent">
        <ul className="ngo-boxes">
          {(Object.keys(PURPOSE_LABEL) as ConsentPurpose[]).map((p) => {
            const s = member.consents[p];
            return (
              <li key={p} className="ngo-box ngo-line">
                <span>{PURPOSE_LABEL[p]}</span>
                <span className="ngo-line-end">
                  <Pill tone={CONSENT_TONE[s.status]}>
                    {CONSENT_TEXT[s.status]}
                  </Pill>
                  {s.changed_at && (
                    <span className="ngo-hint">{day(s.changed_at)}</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        {!gone && change === null && (
          <button
            type="button"
            className={`${btnSmall} ngo-gaptop`}
            onClick={() =>
              setChange({
                purpose: "community_outreach",
                status: "granted",
                method: "verbal",
                confirmed: false,
              })
            }
          >
            Record a change she told you about
          </button>
        )}
        {change && (
          <form onSubmit={saveConsent} className="ngo-box ngo-form ngo-gaptop">
            <label className="ngo-field">
              About
              <SelectField
                value={change.purpose}
                onChange={(e) =>
                  setChange({
                    ...change,
                    purpose: e.target.value as ConsentPurpose,
                    confirmed: false,
                  })
                }
                className={field}
              >
                {(Object.keys(PURPOSE_LABEL) as ConsentPurpose[]).map((p) => (
                  <option key={p} value={p}>
                    {PURPOSE_LABEL[p]}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className="ngo-field">
              She now
              <SelectField
                value={change.status}
                onChange={(e) =>
                  setChange({
                    ...change,
                    status: e.target.value as "granted" | "withdrawn",
                    confirmed: false,
                  })
                }
                className={field}
              >
                <option value="granted">Agrees</option>
                <option value="withdrawn">Withdraws</option>
              </SelectField>
            </label>
            <label className="ngo-field">
              How she told you
              <SelectField
                value={change.method}
                onChange={(e) =>
                  setChange({
                    ...change,
                    method: e.target.value as "verbal",
                  })
                }
                className={field}
              >
                {(
                  Object.keys(METHOD_LABEL) as (keyof typeof METHOD_LABEL)[]
                ).map((m) => (
                  <option key={m} value={m}>
                    {METHOD_LABEL[m]}
                  </option>
                ))}
              </SelectField>
            </label>
            {wipes && (
              <label className="ngo-check ngo-wide ngo-warn" data-top="true">
                <input
                  type="checkbox"
                  checked={change.confirmed}
                  onChange={(e) =>
                    setChange({ ...change, confirmed: e.target.checked })
                  }
                />
                I understand this removes her name, phone, village, home
                location and visit notes at once, and cannot be undone.
              </label>
            )}
            {!!consent.error && (
              <div className="ngo-wide">
                <ErrorNote error={consent.error} />
              </div>
            )}
            <div className="ngo-actions ngo-wide">
              <button
                type="submit"
                className={btnPrimary}
                disabled={consent.isPending || (wipes && !change.confirmed)}
              >
                {consent.isPending ? "Saving…" : "Record"}
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => setChange(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </DrawerPart>

      <DrawerPart title="Recent home visits">
        {member.visits.length === 0 ? (
          <p className="ngo-text">No visits yet.</p>
        ) : (
          <ul className="ngo-list">
            {member.visits.map((v) => (
              <Item
                key={v.id}
                lead={<DayLeaf iso={v.visited_at} />}
                title={day(v.visited_at)}
                sub={v.worker.name}
                end={
                  <>
                    {v.danger_signs.length > 0 && (
                      <Pill
                        tone={
                          v.danger_severity === "emergency" ? "red" : "amber"
                        }
                      >
                        {v.danger_signs.length} danger sign
                        {v.danger_signs.length === 1 ? "" : "s"}
                      </Pill>
                    )}
                  </>
                }
              />
            ))}
          </ul>
        )}
      </DrawerPart>

      <DrawerPart title="Referrals to hospitals">
        {member.referrals.length === 0 ? (
          <p className="ngo-text">None sent.</p>
        ) : (
          <ul className="ngo-list">
            {member.referrals.map((r) => (
              <Item
                key={r.id}
                lead={<Dot icon={Hospital} tone="soft" size={19} />}
                title={r.hospital.name}
                sub={r.outcome}
              />
            ))}
          </ul>
        )}
      </DrawerPart>
    </>
  );
}

export function MemberDrawer({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isLoading, error } = useCommunityMember(id);
  return (
    <Drawer
      label="Community member"
      lead={
        data &&
        (data.deidentified ? (
          <Dot icon={LockKeyhole} />
        ) : (
          <Face id={data.id} size={64} palette="ngo" />
        ))
      }
      title={data ? memberName(data) : "Community member"}
      badges={
        data && (
          <Pill tone={data.status === "active" ? "green" : "slate"}>
            {data.status === "active"
              ? "Active"
              : data.status === "withdrawn"
                ? "Consent withdrawn"
                : "Closed"}
          </Pill>
        )
      }
      onClose={onClose}
    >
      {isLoading && <Loader kind="water" label="Loading her details" />}
      <ErrorNote error={error} />
      {/* Keyed by id, not updated_at: a reload after a conflict must keep the
          coordinator's typed edit, now made on the newer copy. */}
      {data && <Detail key={data.id} member={data} />}
    </Drawer>
  );
}
