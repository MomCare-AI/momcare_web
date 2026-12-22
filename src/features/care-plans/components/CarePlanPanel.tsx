"use client";

import { useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Lock,
  Pencil,
  Phone,
  RotateCcw,
  Salad,
} from "lucide-react";

import { usePortal } from "@/app/(portal)/dashboard/portal";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/ActionMenu";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { canonicalLevel, riskLabel } from "@/features/monitoring/types";
import {
  STATUS_TEXT,
  TREND_TEXT,
  carePlanPermissions,
  isEditable,
  weekRangeLabel,
} from "../carePlanLogic";
import { useCarePlanActions, useCurrentCarePlan } from "../hooks/useCarePlan";
import type { CarePlan } from "../types";
import { AllergiesEditor } from "./AllergiesEditor";
import { CarePlanEntries } from "./CarePlanEntries";
import { CarePlanSection } from "./CarePlanSection";
import { CarePlanStickyHeader } from "./CarePlanStickyHeader";
import { RecapText } from "./RecapText";
import { SourcesBlock } from "./SourcesBlock";
import s from "./carePlan.module.css";

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : null;

/**
 * Patient page -> Care Plan tab (staff view).
 *
 * One call returns the whole plan for the week she is in. A plan can be `null`
 * (no readings yet); while it is `preparing` or has an `update_pending` the
 * hook polls every few seconds and stops by itself when both clear.
 */
export function CarePlanPanel({ pregnancyId }: { pregnancyId: string }) {
  const query = useCurrentCarePlan(pregnancyId);

  if (query.isPending) {
    return (
      <Card>
        <div className="mc-rows">
          <RowSkeleton count={4} variant="plain" />
        </div>
      </Card>
    );
  }

  if (query.isError) {
    // "Could not load" is not "there is no plan" — the two must not look alike.
    return (
      <Card>
        <EmptyState
          icon={<Salad size={20} strokeWidth={1.9} aria-hidden />}
          title="The care plan could not be loaded"
          text="This is a problem reaching the server, not a statement that she has no plan."
          actions={
            <button className="mc-btn" onClick={() => query.refetch()}>
              Try again
            </button>
          }
        />
      </Card>
    );
  }

  const {
    care_plan: plan,
    preparing,
    update_pending,
    status_message,
  } = query.data;

  const banner = (preparing || update_pending) && (
    <p className="mc-alert mc-alert-notice" role="status" aria-live="polite">
      <Loader2 size={14} strokeWidth={2} className="mc-spin" aria-hidden />
      {status_message ??
        (preparing
          ? "Her plan for this week is being prepared."
          : "Her newest reading is still being looked at.")}
    </p>
  );

  if (!plan) {
    return (
      <>
        {banner}
        {!preparing && (
          <Card>
            <EmptyState
              icon={<Salad size={20} strokeWidth={1.9} aria-hidden />}
              title="No care plan yet"
              text="A plan is written after her first reading. Take a first reading and it will appear here."
            />
          </Card>
        )}
      </>
    );
  }

  return (
    <>
      {banner}
      <CarePlanView pregnancyId={pregnancyId} plan={plan} />
    </>
  );
}

function CarePlanView({
  pregnancyId,
  plan,
}: {
  pregnancyId: string;
  plan: CarePlan;
}) {
  const { user } = usePortal();
  const { canWriteMedications, canFinalize } = carePlanPermissions(
    user.role_code
  );
  const actions = useCarePlanActions(pregnancyId, plan.id);
  const editable = isEditable(plan);
  const [editingAllergies, setEditingAllergies] = useState(false);
  const [sub, setSub] = useState<"plan" | "medication" | "notes">("plan");

  const stateChange = [actions.review, actions.finalize, actions.reopen];
  const stateBusy = stateChange.some((a) => a.isPending);
  const stateError = messageOf(stateChange.find((a) => a.isError)?.error);

  const week = plan.week;
  const entriesError = (...ms: { error: unknown }[]) =>
    messageOf(ms.find((m) => m.error)?.error);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* The important things first. Which week this is, where the plan
          stands and what can be done about it share one row; last week's
          progress and the quick advice sit side by side beneath it. The card
          and the tabs stay on screen under the patient header, and the card
          shrinks to its title line once you scroll. */}
      <CarePlanStickyHeader>
        {() => (
          <>
            <Card>
              <CardHeader
                style={{ flexWrap: "wrap", gap: 12, alignItems: "center" }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="mc-card-title">
                    {[
                      `Month ${plan.month_number}`,
                      plan.weeks_label,
                      plan.trimester ? `Trimester ${plan.trimester}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    {week &&
                      ` · This week: week ${week.week_number} (${weekRangeLabel(week.week_start, week.week_end)})`}
                  </div>
                </div>

                {/* Where the plan stands and what can be done about it, on the
              same row as which week it is. */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  {(() => {
                    const badge = (
                      <>
                        {plan.status === "finalized" ? (
                          <Lock size={12} strokeWidth={2.2} aria-hidden />
                        ) : (
                          <CheckCircle2
                            size={12}
                            strokeWidth={2.2}
                            aria-hidden
                          />
                        )}
                        {stateBusy ? "Saving…" : STATUS_TEXT[plan.status]}
                      </>
                    );
                    const badgeClass = `mc-badge ${plan.status === "finalized" ? "mc-badge-stable" : plan.status === "reviewed" ? "mc-badge-info" : "mc-badge-neutral"}`;
                    const run = (go: () => void) => {
                      stateChange.forEach((x) => x.reset());
                      go();
                    };
                    const canChange =
                      plan.status === "in_progress" ||
                      (canFinalize &&
                        (plan.status === "reviewed" ||
                          plan.status === "finalized"));
                    if (!canChange)
                      return <span className={badgeClass}>{badge}</span>;
                    return (
                      <ActionMenu
                        label="Change plan status"
                        triggerClassName={`${badgeClass} mc-badge-button`}
                        trigger={
                          <>
                            {badge}
                            <ChevronDown
                              size={13}
                              strokeWidth={2.4}
                              aria-hidden
                            />
                          </>
                        }
                      >
                        {plan.status === "in_progress" && (
                          <ActionMenuItem
                            icon={<CheckCircle2 size={14} strokeWidth={2} />}
                            label="Mark reviewed"
                            disabled={stateBusy}
                            onClick={() => run(() => actions.review.mutate())}
                          />
                        )}
                        {canFinalize && plan.status === "reviewed" && (
                          <ActionMenuItem
                            icon={<Lock size={14} strokeWidth={2} />}
                            label="Finalize"
                            disabled={stateBusy}
                            onClick={() => run(() => actions.finalize.mutate())}
                          />
                        )}
                        {canFinalize && plan.status === "finalized" && (
                          <ActionMenuItem
                            icon={<RotateCcw size={14} strokeWidth={2} />}
                            label="Reopen to edit"
                            disabled={stateBusy}
                            onClick={() => run(() => actions.reopen.mutate())}
                          />
                        )}
                      </ActionMenu>
                    );
                  })()}
                </div>
              </CardHeader>

              {stateError && (
                <CardBody>
                  <p className="mc-alert mc-alert-error" role="alert">
                    <AlertCircle size={14} strokeWidth={2} aria-hidden />
                    {stateError}
                  </p>
                </CardBody>
              )}
            </Card>

            {/* Three sections of the plan, as a child nav under the header. */}
            <div
              className="mc-subtabs"
              role="tablist"
              aria-label="Care plan section"
            >
              {(
                [
                  ["plan", "Exercise & nutrition", null],
                  ["medication", "Medication", plan.medications.length],
                  ["notes", "Notes", plan.notes.length],
                ] as const
              ).map(([id, label, count]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={sub === id}
                  aria-current={sub === id ? "page" : undefined}
                  className="mc-subtab"
                  onClick={() => setSub(id)}
                >
                  {label}
                  {count !== null && (
                    <span className="mc-tab-count">{count}</span>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </CarePlanStickyHeader>

      {sub === "plan" && (
        <>
          {/* A short card for the latest worse reading. It never replaces the
            weekly plan, and is gone once the week has been re-planned. */}
          {plan.reading_advice && (
            <ReadingAdviceCard advice={plan.reading_advice} />
          )}
          {/* Nutrition on the left; last week's recap on its right, with the
            exercise card stacked beneath the recap. */}
          <div className="mc-grid-even" style={{ marginBottom: 0 }} data-twocol>
            <CarePlanSection
              section="nutrition"
              data={plan.nutrition}
              actions={actions}
              editable={editable}
            />
            <div className="mc-stack">
              {plan.progress?.text && (
                <Card>
                  <CardHeader className={`${s.head} ${s.headRecap}`}>
                    <div className={s.headTitle}>
                      <span className={s.headIcon} aria-hidden>
                        <CalendarDays size={18} strokeWidth={1.9} />
                      </span>
                      <div className="mc-card-title">How she did last week</div>
                    </div>
                  </CardHeader>
                  <CardBody className={s.tintedBody}>
                    <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6 }}>
                      <RecapText text={plan.progress.text} />
                    </p>
                  </CardBody>
                </Card>
              )}
              <CarePlanSection
                section="exercise"
                data={plan.exercise}
                actions={actions}
                editable={editable}
              />
              <Card>
                <CardHeader>
                  <div>
                    <div className="mc-card-title">
                      This plan was built around…
                    </div>
                    <div className="mc-card-sub">
                      Food allergies, diet and conditions on her record
                    </div>
                  </div>
                  {editable && (
                    <button
                      type="button"
                      className={`mc-btn-ghost mc-btn-sm ${s.touch}`}
                      onClick={() => {
                        actions.saveAllergies.reset();
                        setEditingAllergies(true);
                      }}
                    >
                      <Pencil size={12} strokeWidth={2} aria-hidden />
                      Edit
                    </button>
                  )}
                </CardHeader>
                <CardBody>
                  <dl
                    style={{
                      margin: 0,
                      display: "grid",
                      gap: 6,
                      fontSize: 13.5,
                    }}
                  >
                    <div>
                      <dt className="mc-hint">Food allergies</dt>
                      <dd style={{ margin: 0 }}>
                        {plan.allergies_and_conditions.food_allergies.length
                          ? plan.allergies_and_conditions.food_allergies.join(
                              ", "
                            )
                          : "None recorded"}
                      </dd>
                    </div>
                    <div>
                      <dt className="mc-hint">Dietary preference</dt>
                      <dd style={{ margin: 0 }}>
                        {plan.allergies_and_conditions.dietary_preference}
                      </dd>
                    </div>
                    <div>
                      <dt className="mc-hint">Conditions</dt>
                      <dd style={{ margin: 0 }}>
                        {plan.allergies_and_conditions.conditions.length
                          ? plan.allergies_and_conditions.conditions
                              .map((c) => c.label)
                              .join(", ")
                          : "None recorded"}
                      </dd>
                    </div>
                  </dl>
                </CardBody>
              </Card>
            </div>
          </div>
          {plan.weeks.length > 1 && (
            <div className="mc-grid-even" style={{ marginBottom: 0 }}>
              <Card>
                <CardHeader>
                  <div className="mc-card-title">Weeks this month</div>
                </CardHeader>
                <CardBody>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {plan.weeks.map((w) => {
                      const trend =
                        typeof w.trend === "string"
                          ? TREND_TEXT[w.trend]
                          : null;
                      return (
                        <span
                          key={w.week_number}
                          className="mc-badge mc-badge-neutral"
                        >
                          Week {w.week_number}
                          {trend ? ` · ${trend}` : ""}
                        </span>
                      );
                    })}
                  </div>
                </CardBody>
              </Card>
            </div>
          )}
        </>
      )}

      {sub === "medication" && (
        <CarePlanEntries
          title="Medication (from your provider)"
          subtitle="Written only by doctors — the AI never writes medicines."
          emptyText="No medication has been added."
          placeholder="Write the medicine, dose and how often…"
          entries={plan.medications}
          canWrite={canWriteMedications}
          editable={editable}
          addLabel="Add medication"
          busy={
            actions.addMedication.isPending ||
            actions.editMedication.isPending ||
            actions.removeMedication.isPending
          }
          error={entriesError(
            actions.addMedication,
            actions.editMedication,
            actions.removeMedication
          )}
          onAdd={(text, done) =>
            actions.addMedication.mutate(text, { onSuccess: done })
          }
          onEdit={(id, text, done) =>
            actions.editMedication.mutate({ id, text }, { onSuccess: done })
          }
          onRemove={(id) => actions.removeMedication.mutate(id)}
          onDismissError={() => {
            actions.addMedication.reset();
            actions.editMedication.reset();
            actions.removeMedication.reset();
          }}
        />
      )}

      {sub === "notes" && (
        <CarePlanEntries
          title="Notes from your care team"
          emptyText="No notes yet."
          placeholder="Write a note for the care team…"
          entries={plan.notes}
          canWrite
          editable={editable}
          addLabel="Add note"
          busy={
            actions.addNote.isPending ||
            actions.editNote.isPending ||
            actions.removeNote.isPending
          }
          error={entriesError(
            actions.addNote,
            actions.editNote,
            actions.removeNote
          )}
          onAdd={(text, done) =>
            actions.addNote.mutate(text, { onSuccess: done })
          }
          onEdit={(id, text, done) =>
            actions.editNote.mutate({ id, text }, { onSuccess: done })
          }
          onRemove={(id) => actions.removeNote.mutate(id)}
          onDismissError={() => {
            actions.addNote.reset();
            actions.editNote.reset();
            actions.removeNote.reset();
          }}
        />
      )}

      {editingAllergies && (
        <AllergiesEditor
          current={plan.allergies_and_conditions}
          saving={actions.saveAllergies.isPending}
          error={messageOf(actions.saveAllergies.error)}
          onClose={() => setEditingAllergies(false)}
          onSave={(input) =>
            actions.saveAllergies.mutate(input, {
              onSuccess: () => setEditingAllergies(false),
            })
          }
        />
      )}

      {/* Always shown, unchanged. */}
      <Card>
        <CardBody style={{ paddingTop: 22 }}>
          <p style={{ margin: 0, fontSize: 13.5 }}>{plan.disclaimer}</p>
          {plan.warning_signs.length > 0 && (
            <ul className={s.bullets} style={{ marginTop: 10 }}>
              {plan.warning_signs.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

/**
 * "Right now": short advice after her latest worse reading. It says which
 * reading it answers and, when the advice asks for it, that she should contact
 * her care team. A reading with no level is not given one.
 */
function ReadingAdviceCard({
  advice,
}: {
  advice: NonNullable<CarePlan["reading_advice"]>;
}) {
  const level = canonicalLevel(advice.risk_level);
  const when = formatDateTime(advice.for_reading_at);

  return (
    <Card>
      <CardHeader>
        <div>
          <div className="mc-card-title">Right now</div>
          <div className={s.nowWhy}>
            {level ? (
              <>
                <span>After a</span>
                <span className={s.level} data-level={level}>
                  {riskLabel(level)} risk
                </span>
                <span>reading{when ? ` on ${when}` : ""}</span>
              </>
            ) : (
              <span>After a reading{when ? ` on ${when}` : ""}</span>
            )}
          </div>
        </div>
      </CardHeader>
      <CardBody>
        {advice.tips.length > 0 && (
          <ul className={s.bullets}>
            {advice.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {advice.contact_care_team && advice.contact_message && (
          <p className={s.nowCall}>
            <Phone size={16} strokeWidth={1.9} aria-hidden />
            {advice.contact_message}
          </p>
        )}
        <SourcesBlock
          basis={advice.basis}
          sources={advice.sources}
          sourceLinks={advice.source_links}
          notice={advice.generated_by_ai_notice}
        />
      </CardBody>
    </Card>
  );
}
