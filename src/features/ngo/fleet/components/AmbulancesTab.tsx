"use client";

import { useState } from "react";
import { Ambulance as AmbulanceIcon, Plus, TriangleAlert } from "lucide-react";

import { HubAside } from "@/shared/ui/HubAside";
import {
  AdminAreaPicker,
  type AreaChoice,
} from "@/features/geo/components/AdminAreaPicker";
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
  Card,
  Choices,
  Dot,
  Empty,
  Facts,
  Figures,
  FormCard,
  Person,
} from "../../components/blocks";
import { ReasonForm } from "../../components/ReasonForm";
import { baseOf, fleetBars } from "../numbers";
import { Loader } from "@/shared/ui/Loader";
import { AxisBars } from "@/shared/ui/charts";
import { useAmbulanceMutations, useAmbulances } from "../hooks";
import {
  VEHICLE_TYPES,
  type Ambulance,
  type AmbulanceInput,
  type AmbulanceStatus,
} from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const STATUS_PILL: Record<
  AmbulanceStatus,
  {
    tone: "green" | "amber" | "slate";
    label: string;
    dot: "main" | "medium" | "soft";
  }
> = {
  available: { tone: "green", label: "Available", dot: "main" },
  busy: { tone: "amber", label: "On a case", dot: "medium" },
  off: { tone: "slate", label: "Off duty", dot: "soft" },
};

function blank(country: string): AmbulanceInput {
  return {
    registration_number: "",
    vehicle_type: "bls",
    capacity: 1,
    status: "available",
    country_code: country,
    base_admin1: null,
    base_admin2: null,
    base_address: "",
    remarks: "",
  };
}

function fromAmbulance(a: Ambulance, country: string): AmbulanceInput {
  return {
    registration_number: a.registration_number,
    vehicle_type: a.vehicle_type,
    capacity: a.capacity,
    status: a.status === "off" ? "off" : "available",
    country_code: a.base_area.country_code || country,
    base_admin1: a.base_area.admin1,
    base_admin2: a.base_area.admin2,
    base_address: a.base_address,
    remarks: a.remarks,
  };
}

export function AmbulancesTab({ country }: { country: string }) {
  const list = useAmbulances();
  const { add, update, deactivate } = useAmbulanceMutations();
  // `null` = the form is closed; "new" = adding; otherwise the id being edited.
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<AmbulanceInput>(blank(country));
  // The ambulance being taken out of service.
  const [removing, setRemoving] = useState<string | null>(null);
  // On a case the server shows "busy" and hides the stored status, so the
  // form cannot know it: unless the user changes the status, leave it out of
  // the edit (review batch 43: an "off duty" ambulance came back available
  // after any edit made during a case).
  const [busyAtEdit, setBusyAtEdit] = useState(false);

  const close = () => {
    setEditing(null);
    setBusyAtEdit(false);
    setForm(blank(country));
  };
  const area: AreaChoice = {
    admin1: form.base_admin1,
    admin2: form.base_admin2,
  };
  const saving = add.isPending || update.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      ...form,
      registration_number: form.registration_number.trim(),
    };
    if (editing === "new") add.mutate(input, { onSuccess: close });
    else if (editing) {
      const { status, ...rest } = input;
      update.mutate(
        {
          id: editing,
          input: busyAtEdit && status === "available" ? rest : input,
        },
        { onSuccess: close }
      );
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
              setForm(blank(country));
              setEditing("new");
            }}
          >
            <Plus size={17} strokeWidth={1.9} aria-hidden />
            Add an ambulance
          </button>
        </HubAside>
      )}

      {editing !== null && (
        <FormCard
          icon={AmbulanceIcon}
          title={editing === "new" ? "Add an ambulance" : "Edit ambulance"}
          text="Only an available ambulance can be sent to a case."
          onSubmit={submit}
        >
          <label className="ngo-field">
            Registration number
            <input
              maxLength={40}
              required
              value={form.registration_number}
              onChange={(e) =>
                setForm({ ...form, registration_number: e.target.value })
              }
              className={field}
            />
          </label>
          <label className="ngo-field">
            Type
            <SelectField
              value={form.vehicle_type}
              onChange={(e) =>
                setForm({
                  ...form,
                  vehicle_type: e.target
                    .value as AmbulanceInput["vehicle_type"],
                })
              }
              className={field}
            >
              {VEHICLE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="ngo-field">
            Patients it can carry
            <input
              type="number"
              min={1}
              max={20}
              required
              value={form.capacity}
              onChange={(e) =>
                setForm({ ...form, capacity: Number(e.target.value) })
              }
              className={field}
            />
          </label>
          <label className="ngo-field">
            Availability
            <SelectField
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as "available" | "off",
                })
              }
              className={field}
            >
              <option value="available">Available</option>
              <option value="off">Off duty</option>
            </SelectField>
          </label>
          <div className="ngo-wide">
            <p className="ngo-field">Where it is based</p>
            <AdminAreaPicker
              country={form.country_code || country}
              value={area}
              idPrefix="ambulance-base"
              onChange={(a) =>
                setForm({
                  ...form,
                  base_admin1: a.admin1,
                  base_admin2: a.admin2,
                })
              }
            />
          </div>
          <label className="ngo-field ngo-wide">
            Base address (optional)
            <input
              maxLength={255}
              value={form.base_address}
              onChange={(e) =>
                setForm({ ...form, base_address: e.target.value })
              }
              className={field}
            />
          </label>
          <label className="ngo-field ngo-wide">
            Remarks (optional)
            <input
              maxLength={500}
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              className={field}
            />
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

      <ErrorNote error={list.error} />
      {list.isLoading && (
        <div className="ngo-waiting">
          <Loader kind="water" label="Loading the fleet" />
        </div>
      )}
      {list.data?.length === 0 && (
        <Card>
          <Empty
            icon={AmbulanceIcon}
            title="No ambulances yet."
            text="Add the first one, then the people who crew it."
          />
        </Card>
      )}

      {!!list.data?.length && (
        <>
          <Overview fleet={list.data} />
          <ul className="ngo-fleet">
            {list.data.map((a) => {
              const state = STATUS_PILL[a.status];
              return (
                <li key={a.id} className="ngo-card ngo-van">
                  <div className="ngo-program-head">
                    <Dot icon={AmbulanceIcon} tone={state.dot} size={24} />
                    <div className="ngo-item-main">
                      <h3 className="ngo-card-title">
                        {a.registration_number}
                      </h3>
                      <p className="ngo-card-note">{a.vehicle_type_label}</p>
                    </div>
                    <Pill tone={state.tone}>{state.label}</Pill>
                  </div>
                  <Facts
                    items={[
                      { label: "Based in", value: baseOf(a) || "Not given" },
                      {
                        label: "Can carry",
                        value: `${a.capacity} patient${a.capacity === 1 ? "" : "s"}`,
                      },
                    ]}
                  />
                  {a.base_address && (
                    <p className="ngo-hint">{a.base_address}</p>
                  )}
                  {a.remarks && <p className="ngo-hint">{a.remarks}</p>}
                  <div className="ngo-van-crew">
                    {a.crew.length === 0 ? (
                      <p className="ngo-warn">
                        <TriangleAlert
                          size={17}
                          strokeWidth={1.9}
                          aria-hidden
                        />
                        No crew on this ambulance
                      </p>
                    ) : (
                      a.crew.map((c) => (
                        <Person
                          key={c.id}
                          staff
                          id={c.user?.id ?? c.id}
                          name={c.name}
                          sub={c.role_label}
                          size={36}
                        />
                      ))
                    )}
                  </div>
                  {removing === a.id ? (
                    <ReasonForm
                      label="Why is it leaving the fleet?"
                      busy={deactivate.isPending}
                      error={deactivate.error}
                      onBack={() => setRemoving(null)}
                      onConfirm={(reason) =>
                        deactivate.mutate(
                          { id: a.id, reason },
                          { onSuccess: () => setRemoving(null) }
                        )
                      }
                    />
                  ) : (
                    <div className="ngo-actions">
                      <button
                        type="button"
                        className={btnSmall}
                        onClick={() => {
                          setForm(fromAmbulance(a, country));
                          setBusyAtEdit(a.status === "busy");
                          setEditing(a.id);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={btnSmallDanger}
                        disabled={a.status === "busy"}
                        title={
                          a.status === "busy"
                            ? "It is on an open case"
                            : undefined
                        }
                        onClick={() => setRemoving(a.id)}
                      >
                        Remove
                      </button>
                      {a.status === "busy" && (
                        <span className="ngo-hint">
                          It is on an open case, so it stays in the fleet.
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

/** The fleet at a glance: what can go now, and where it stands. */
function Overview({ fleet }: { fleet: Ambulance[] }) {
  const [by, setBy] = useState<"type" | "base">("type");
  const count = (status: AmbulanceStatus) =>
    fleet.filter((a) => a.status === status).length;
  const seats = fleet
    .filter((a) => a.status === "available")
    .reduce((n, a) => n + a.capacity, 0);
  return (
    <Card
      title="What can go now"
      tools={
        <Choices
          size="sm"
          label="Group the fleet"
          value={by}
          onChange={setBy}
          options={[
            { value: "type", label: "Vehicle" },
            { value: "base", label: "Base" },
          ]}
        />
      }
    >
      <div className="ngo-plot">
        <Figures
          items={[
            {
              label: `of ${fleet.length} ready to go`,
              value: count("available"),
            },
            { label: "out with a patient", value: count("busy") },
            { label: "patients the ready ones carry", value: seats },
          ]}
        />
        <AxisBars
          label="Ambulances by status"
          yLabel="Ambulances"
          xLabel={by === "type" ? "Kind of vehicle" : "Where it is based"}
          height={214}
          bars={fleetBars(fleet, by)}
          series={[
            { key: "available", label: "Available", tone: "main" },
            { key: "busy", label: "On a case", tone: "medium" },
            { key: "off", label: "Off duty", tone: "soft" },
          ]}
        />
      </div>
    </Card>
  );
}
