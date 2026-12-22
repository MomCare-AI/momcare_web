"use client";

import { useState } from "react";
import {
  Ambulance as AmbulanceIcon,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";

import { HubAside } from "@/shared/ui/HubAside";
import { useNgoMembers } from "../../account/hooks";
import {
  ErrorNote,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "../../components/ui";
import {
  Card,
  Choices,
  Dot,
  Empty,
  EmptyRow,
  Figures,
  FormCard,
  Item,
  Person,
  TableCard,
  useSteps,
} from "../../components/blocks";
import { TableRowsSkeleton } from "../../components/NgoSkeletons";
import { ReasonForm } from "../../components/ReasonForm";
import { baseOf, roleBars } from "../numbers";
import { AxisBars } from "@/shared/ui/charts";
import { useAmbulances, useCrew, useCrewMutations } from "../hooks";
import {
  CREW_ROLES,
  type Ambulance,
  type CrewInput,
  type CrewMember,
} from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const BLANK: CrewInput = {
  name: "",
  role: "driver",
  phone: "",
  ambulance: null,
  user: null,
};

export function CrewTab() {
  const crew = useCrew();
  const ambulances = useAmbulances();
  const members = useNgoMembers();
  const { add, update, deactivate } = useCrewMutations();
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<CrewInput>(BLANK);
  const [removing, setRemoving] = useState<string | null>(null);

  const close = () => {
    setEditing(null);
    setForm(BLANK);
  };
  const edit = (m: CrewMember) => {
    setForm({
      name: m.name,
      role: m.role,
      phone: m.phone,
      // A deactivated ambulance is not in the picker and the server refuses
      // it: an edit of her phone failed with an ambulance error while the
      // form showed "Not assigned" (review batch 43).
      ambulance: ambulances.data?.some((a) => a.id === m.ambulance_id)
        ? m.ambulance_id
        : null,
      user: m.user?.id ?? null,
    });
    setEditing(m.id);
  };
  const [show, setShow] = useState<"all" | "free">("all");
  const steps = useSteps(
    show === "all" ? crew.data : crew.data?.filter((m) => !m.ambulance_id)
  );
  const saving = add.isPending || update.isPending;
  const plate = (id: string | null) =>
    ambulances.data?.find((a) => a.id === id)?.registration_number;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing === "new") add.mutate(form, { onSuccess: close });
    else if (editing)
      update.mutate({ id: editing, input: form }, { onSuccess: close });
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
            Add a crew member
          </button>
        </HubAside>
      )}

      {editing !== null && (
        <FormCard
          icon={UserPlus}
          title={editing === "new" ? "Add a crew member" : "Edit crew member"}
          text="A sign-in account lets their phone send the ambulance's position."
          onSubmit={submit}
        >
          <label className="ngo-field">
            Name
            <input
              maxLength={120}
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            Phone
            <input
              required
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            Role
            <SelectField
              value={form.role}
              onChange={(e) =>
                setForm({
                  ...form,
                  role: e.target.value as CrewInput["role"],
                })
              }
              className={field}
            >
              {CREW_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="ngo-field">
            Ambulance
            <SelectField
              value={form.ambulance ?? ""}
              onChange={(e) =>
                setForm({ ...form, ambulance: e.target.value || null })
              }
              className={field}
            >
              <option value="">Not assigned</option>
              {ambulances.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.registration_number}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="ngo-field ngo-wide">
            Sign-in account (the app that sends the ambulance&apos;s position)
            <SelectField
              value={form.user ?? ""}
              onChange={(e) =>
                setForm({ ...form, user: e.target.value || null })
              }
              className={field}
            >
              <option value="">No account</option>
              {members.data
                ?.filter((m) => m.is_active)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {`${m.first_name} ${m.last_name}`.trim() || m.email}
                  </option>
                ))}
            </SelectField>
          </label>
          <div className="ngo-wide ngo-stackgap">
            <ErrorNote error={add.error ?? update.error} />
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

      <ErrorNote error={crew.error} />

      {!!crew.data?.length && (
        <Overview crew={crew.data} fleet={ambulances.data} />
      )}

      <TableCard
        title="Crew"
        count={crew.data?.length}
        more={steps.more}
        tools={
          !!crew.data?.length && (
            <Choices
              size="sm"
              label="Which crew"
              value={show}
              onChange={setShow}
              options={[
                { value: "all", label: "Everyone" },
                { value: "free", label: "Without an ambulance" },
              ]}
            />
          )
        }
      >
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Phone</th>
            <th>Ambulance</th>
            <th>Sign-in account</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {crew.isLoading && <TableRowsSkeleton cols={6} rows={5} />}
          {crew.data && !steps.rows?.length && (
            <EmptyRow
              cols={6}
              icon={Users}
              title={
                crew.data.length
                  ? "Everyone has an ambulance."
                  : "No crew members yet."
              }
              text={
                crew.data.length
                  ? undefined
                  : "Add the drivers, nurses and medics who go out with your ambulances."
              }
            />
          )}
          {steps.rows?.map((m) => (
            <tr key={m.id}>
              <td className="mc-dtable-primary">
                <Person staff id={m.user?.id ?? m.id} name={m.name} />
              </td>
              <td>{m.role_label}</td>
              <td>
                <a className="ngo-rowlink" href={`tel:${m.phone}`}>
                  {m.phone}
                </a>
              </td>
              <td>
                {plate(m.ambulance_id) ?? (
                  <span className="ngo-hint">Not assigned</span>
                )}
              </td>
              <td>
                {m.user?.name || <span className="ngo-hint">No account</span>}
              </td>
              <td>
                {removing === m.id ? (
                  <ReasonForm
                    label="Why are they leaving the crew?"
                    busy={deactivate.isPending}
                    error={deactivate.error}
                    onBack={() => setRemoving(null)}
                    onConfirm={(reason) =>
                      deactivate.mutate(
                        { id: m.id, reason },
                        { onSuccess: () => setRemoving(null) }
                      )
                    }
                  />
                ) : (
                  <div className="ngo-actions">
                    <button
                      type="button"
                      className={btnSmall}
                      onClick={() => edit(m)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={btnSmallDanger}
                      onClick={() => setRemoving(m.id)}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </TableCard>
    </>
  );
}

/** Who goes out with the fleet, and which ambulances nobody goes out with. */
function Overview({
  crew,
  fleet,
}: {
  crew: CrewMember[];
  fleet: Ambulance[] | undefined;
}) {
  const assigned = crew.filter((m) => m.ambulance_id).length;
  const empty = fleet?.filter(
    (a) => !crew.some((m) => m.ambulance_id === a.id)
  );
  return (
    <div className="ngo-split">
      <Card title="Crew by role">
        <div className="ngo-plot">
          <Figures
            items={[
              { label: "people in the crew", value: crew.length },
              { label: "on an ambulance", value: assigned },
              {
                label: "with a sign-in",
                value: crew.filter((m) => m.user).length,
              },
            ]}
          />
          <AxisBars
            label="Crew by role"
            yLabel="People"
            height={214}
            bars={roleBars(crew)}
            series={[
              { key: "on", label: "On an ambulance", tone: "main" },
              { key: "free", label: "Free", tone: "lime" },
            ]}
          />
        </div>
      </Card>
      <Card
        title="Ambulances without a crew"
        count={empty?.length || undefined}
      >
        {empty?.length === 0 ? (
          <Empty
            icon={ShieldCheck}
            tone="lime"
            title="Every ambulance has a crew"
          />
        ) : (
          <ul className="ngo-list">
            {empty?.map((a) => (
              <Item
                key={a.id}
                lead={<Dot icon={AmbulanceIcon} size={18} />}
                title={a.registration_number}
                sub={[a.vehicle_type_label, baseOf(a)]
                  .filter(Boolean)
                  .join(" · ")}
              />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
