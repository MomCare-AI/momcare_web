"use client";

import { useState } from "react";
import { HeartHandshake, UserPlus, Users, Watch } from "lucide-react";

import { useNgoApplications } from "@/features/ngo/hooks/useNgoBands";
import {
  Card,
  Choices,
  EmptyRow,
  Facts,
  Figures,
  FormCard,
  Person,
  TableCard,
  When,
  useSteps,
} from "@/features/ngo/components/blocks";
import { TableRowsSkeleton } from "@/features/ngo/components/NgoSkeletons";
import { RANGE_AXIS, barsOverTime } from "@/features/ngo/components/overTime";
import {
  ErrorNote,
  PageHeader,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
  label,
  type PillTone,
} from "@/features/ngo/components/ui";
import { day, daysFromToday } from "@/features/ngo/components/when";
import {
  useBeneficiaries,
  useBeneficiaryMutations,
  useProgrammes,
} from "@/features/ngo/outreach/hooks";
import type { Beneficiary } from "@/features/ngo/outreach/types";
import { Loader } from "@/shared/ui/Loader";
import { SelectField } from "@/shared/ui/SelectField";
import { AxisBars, ShareRows, type ChartTone } from "@/shared/ui/charts";

const ELIGIBILITY: {
  value: string;
  label: string;
  tone: ChartTone;
  pill: PillTone;
}[] = [
  { value: "eligible", label: "Eligible", tone: "main", pill: "green" },
  { value: "under_review", label: "Under review", tone: "lime", pill: "amber" },
  { value: "not_eligible", label: "Not eligible", tone: "none", pill: "slate" },
];
const KEYS = ELIGIBILITY.map((e) => e.value);
const SERIES = ELIGIBILITY.map((e) => ({
  key: e.value,
  label: e.label,
  tone: e.tone,
}));

const BLANK = {
  programme: "",
  band_application: "",
  eligibility: "eligible",
  eligibility_notes: "",
};

export default function NgoBeneficiariesPage() {
  const [programme, setProgramme] = useState("");
  const [activeOnly, setActiveOnly] = useState(true);
  const list = useBeneficiaries(programme, activeOnly);
  const programmes = useProgrammes();
  const applications = useNgoApplications();
  const { enrol, exit } = useBeneficiaryMutations();
  const [enrolling, setEnrolling] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const steps = useSteps(list.data);

  const activeProgrammes =
    programmes.data?.filter((p) => p.status === "active") ?? [];
  // Only an approved application can be enrolled; the server checks her consent.
  const approved =
    applications.data?.filter((a) => a.status === "approved") ?? [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    enrol.mutate(form, {
      onSuccess: () => {
        setEnrolling(false);
        setForm(BLANK);
      },
    });
  };

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Beneficiaries"
        subtitle="Mothers in your programs. Her name and area show only while she agrees to share them."
        action={
          !enrolling ? (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => setEnrolling(true)}
            >
              <UserPlus size={17} strokeWidth={1.9} aria-hidden />
              Enrol a mother
            </button>
          ) : undefined
        }
      />

      {enrolling && (
        <FormCard
          icon={HeartHandshake}
          title="Enrol a mother"
          text="Choose her approved application and the program she joins. No health information is asked or shown here."
          onSubmit={submit}
        >
          <label className={label}>
            Program
            <SelectField
              required
              value={form.programme}
              onChange={(e) => setForm({ ...form, programme: e.target.value })}
              className={field}
            >
              <option value="">Choose a program</option>
              {activeProgrammes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectField>
          </label>
          <label className={label}>
            Approved band application
            <SelectField
              required
              value={form.band_application}
              onChange={(e) =>
                setForm({ ...form, band_application: e.target.value })
              }
              className={field}
            >
              <option value="">Choose an application</option>
              {approved.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.applicantName}, {a.area}
                </option>
              ))}
            </SelectField>
          </label>
          <label className={label}>
            Eligibility
            <SelectField
              value={form.eligibility}
              onChange={(e) =>
                setForm({ ...form, eligibility: e.target.value })
              }
              className={field}
            >
              {ELIGIBILITY.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label className={label}>
            Notes (optional)
            <input
              maxLength={500}
              value={form.eligibility_notes}
              onChange={(e) =>
                setForm({ ...form, eligibility_notes: e.target.value })
              }
              className={field}
            />
          </label>
          {!!enrol.error && (
            <div className="ngo-wide">
              <ErrorNote error={enrol.error} />
            </div>
          )}
          <div className="ngo-actions ngo-wide">
            <button
              type="submit"
              className={btnPrimary}
              disabled={enrol.isPending}
            >
              {enrol.isPending ? "Enrolling…" : "Enrol"}
            </button>
            <button
              type="button"
              className={btnGhost}
              onClick={() => setEnrolling(false)}
            >
              Cancel
            </button>
          </div>
        </FormCard>
      )}

      <ErrorNote error={list.error ?? exit.error} />

      {!list.error && list.data?.length !== 0 && <Overview rows={list.data} />}

      {!list.error && (
        <TableCard
          title="Mothers"
          count={list.data?.length}
          more={steps.more}
          tools={
            <>
              <label className="ngo-check">
                <input
                  type="checkbox"
                  className="ngo-switch"
                  checked={activeOnly}
                  onChange={(e) => setActiveOnly(e.target.checked)}
                />
                Still enrolled only
              </label>
              <div className="ngo-select">
                <SelectField
                  aria-label="Filter by program"
                  value={programme}
                  onChange={(e) => setProgramme(e.target.value)}
                  className={field}
                >
                  <option value="">All programs</option>
                  {programmes.data?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </SelectField>
              </div>
            </>
          }
        >
          <thead>
            <tr>
              <th>Mother</th>
              <th>Area</th>
              <th>Program</th>
              <th>Band</th>
              <th>Eligibility</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.isLoading && <TableRowsSkeleton cols={7} rows={5} />}
            {list.data?.length === 0 && (
              <EmptyRow
                cols={7}
                icon={Users}
                title="No one is enrolled yet."
                text="Enrol a mother whose band application you approved."
              />
            )}
            {steps.rows?.map((b) => (
              <tr key={b.id}>
                <td>
                  <Person
                    id={b.band_application_id}
                    withheld={!b.consent_active}
                    name={
                      b.consent_active
                        ? b.name
                        : "Name withheld (consent withdrawn)"
                    }
                    sub={`Since ${day(b.enrolled_at)}`}
                  />
                </td>
                <td>{b.area?.label ?? "—"}</td>
                <td>{b.programme.name}</td>
                <td>
                  {b.band_serial ? (
                    <span className="ngo-inline">
                      <Watch size={16} strokeWidth={1.9} aria-hidden />
                      {b.band_serial}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  <Pill
                    tone={
                      ELIGIBILITY.find((e) => e.value === b.eligibility)
                        ?.pill ?? "slate"
                    }
                  >
                    {b.eligibility_label}
                  </Pill>
                  {b.eligibility_notes && (
                    <span className="ngo-item-sub">{b.eligibility_notes}</span>
                  )}
                </td>
                <td>
                  {b.is_active ? (
                    <Pill tone="green">Enrolled</Pill>
                  ) : (
                    <>
                      <Pill tone="slate">Left</Pill>
                      {b.exited_at && (
                        <span className="ngo-item-sub">
                          <When iso={b.exited_at} />
                        </span>
                      )}
                    </>
                  )}
                </td>
                <td>
                  {b.is_active &&
                    (leaving === b.id ? (
                      <form
                        className="ngo-rowform"
                        onSubmit={(e) => {
                          e.preventDefault();
                          exit.mutate(
                            { id: b.id, reason },
                            {
                              onSuccess: () => {
                                setLeaving(null);
                                setReason("");
                              },
                            }
                          );
                        }}
                      >
                        <label className={label}>
                          Why is she leaving? (optional)
                          <input
                            maxLength={500}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className={field}
                          />
                        </label>
                        <div className="ngo-actions">
                          <button
                            type="submit"
                            className={btnSmallDanger}
                            disabled={exit.isPending}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className={btnSmall}
                            onClick={() => setLeaving(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        className={btnSmallDanger}
                        onClick={() => {
                          setLeaving(b.id);
                          setReason("");
                        }}
                      >
                        Remove from program
                      </button>
                    ))}
                  {!b.is_active && b.exit_reason && (
                    <span className="ngo-hint">{b.exit_reason}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </TableCard>
      )}
    </div>
  );
}

/** The same mothers as in the table below, counted. */
function Overview({ rows }: { rows: Beneficiary[] | undefined }) {
  const [by, setBy] = useState<"program" | "month">("program");
  if (!rows)
    return (
      <Card title="Mothers by program">
        <Loader kind="report" size="sm" label="Loading" />
      </Card>
    );
  const names = [...new Map(rows.map((b) => [b.programme.id, b.programme]))];
  return (
    <div className="ngo-split">
      <Card
        title={by === "program" ? "Mothers by program" : "New mothers by month"}
        tools={
          <Choices
            size="sm"
            label="Count the mothers by"
            value={by}
            onChange={setBy}
            options={[
              { value: "program", label: "Program" },
              { value: "month", label: "Month" },
            ]}
          />
        }
      >
        <div className="ngo-plot">
          <Figures
            items={[
              { label: "mothers", value: rows.length },
              {
                label: "have a band",
                value: rows.filter((b) => b.band_serial).length,
              },
              { label: "programs", value: names.length },
            ]}
          />
          <AxisBars
            label={by === "program" ? "Mothers by program" : "Mothers by month"}
            yLabel="Mothers"
            xLabel={by === "program" ? "Program" : RANGE_AXIS["12m"]}
            height={222}
            series={SERIES}
            bars={
              by === "month"
                ? barsOverTime(
                    rows,
                    "12m",
                    KEYS,
                    (b) => b.enrolled_at,
                    (b) => b.eligibility
                  )
                : names.map(([id, p]) => ({
                    key: id,
                    label: p.name,
                    parts: KEYS.map((key) => ({
                      key,
                      value: rows.filter(
                        (b) => b.programme.id === id && b.eligibility === key
                      ).length,
                    })),
                  }))
            }
          />
        </div>
      </Card>
      <Card title="Eligibility">
        <p className="ngo-lead">
          <b>{rows.filter((b) => b.eligibility === "eligible").length}</b> of{" "}
          {rows.length} are eligible
        </p>
        <ShareRows
          label="Mothers by eligibility"
          slices={ELIGIBILITY.map((e) => ({
            key: e.value,
            label: e.label,
            tone: e.tone,
            value: rows.filter((b) => b.eligibility === e.value).length,
          }))}
        />
        <div className="ngo-card-foot">
          <Facts
            items={[
              {
                label: "Still without a band",
                value: rows.filter((b) => !b.band_serial).length,
              },
              {
                label: "Joined in the last 30 days",
                value: rows.filter((b) => daysFromToday(b.enrolled_at) > -30)
                  .length,
              },
            ]}
          />
        </div>
      </Card>
    </div>
  );
}
