"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Ambulance,
  ArrowUpRight,
  BellRing,
  Check,
  ChevronDown,
  CircleCheck,
  MoveUpRight,
  Send,
  TrendingUp,
  UserX,
  type LucideIcon,
} from "lucide-react";

import { ago, day, lasted, stamp } from "@/features/daily-work/when";
import { RequestAmbulanceButton } from "@/features/hospital-emergencies/components/RequestAmbulance";
import { RiskBadge } from "@/features/monitoring/components/RiskBadge";
import { Face } from "@/shared/faces/Face";
import { formatGestationalAge } from "@/shared/lib/gestation";
import { Loader } from "@/shared/ui/Loader";
import {
  useAcknowledgeAlert,
  useAlert,
  useResolveAlert,
} from "../hooks/useAlerts";
import { splitReason, type Alert, type AlertEvent } from "../types";
import s from "./alertRow.module.css";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** True when the system asks for reduced motion. The server (and the first
 *  client render) say false, so hydration always matches. */
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.(REDUCED_MOTION);
      query?.addEventListener?.("change", onChange);
      return () => query?.removeEventListener?.("change", onChange);
    },
    () => window.matchMedia?.(REDUCED_MOTION).matches ?? false,
    () => false
  );
}

/** "in 4 min" / "overdue". Deadlines read forward; everything else reads back. */
function until(iso: string | null): { text: string; overdue: boolean } | null {
  if (!iso) return null;
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (minutes < 0) return { text: "overdue", overdue: true };
  if (minutes < 1) return { text: "in under a minute", overdue: false };
  if (minutes < 60) return { text: `in ${minutes} min`, overdue: false };
  return { text: `in ${Math.round(minutes / 60)} h`, overdue: false };
}

/** One alert: who, how serious, what was found, whose hands it is in, and the button that answers it. */
export function AlertRow({
  alert,
  index,
  open,
  onToggle,
  isClinician,
}: {
  alert: Alert;
  index: number;
  open: boolean;
  onToggle: () => void;
  isClinician: boolean;
}) {
  const next = until(alert.next_escalation_at);
  // The rows fade in and the trail opens with a height animation; both are
  // instant for anyone who has asked the system for reduced motion.
  const reduceMotion = usePrefersReducedMotion();
  const answerable = isClinician && alert.status === "open";

  return (
    <motion.div
      className={s.row}
      data-open={open}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { duration: 0.22, delay: Math.min(index, 8) * 0.035 }
      }
    >
      <div className={s.line}>
        <button
          type="button"
          className={s.head}
          onClick={onToggle}
          aria-expanded={open}
        >
          <span className={s.who}>
            <Face id={alert.patient_id} size={48} />
            <span className={s.whoText}>
              <span className={s.name}>{alert.patient_name}</span>
              <span className={s.quiet}>
                {formatGestationalAge(alert.gestational_age)}
              </span>
            </span>
          </span>

          <span className={s.level}>
            <RiskBadge level={alert.level} />
            {/* Status carries a word as well as a colour — colour alone is not
                a label a colour-blind clinician can read. */}
            <span className={s.quiet}>{alert.status_display}</span>
          </span>

          <span className={s.found}>
            {alert.reasons.slice(0, 2).map((reason) => (
              <Reason key={reason} text={reason} />
            ))}
            {alert.ambulance_suggested && (
              <span className={s.ambulance}>
                <Ambulance size={15} strokeWidth={1.9} aria-hidden />
                Ambulance may be needed
              </span>
            )}
          </span>

          <span className={s.hands}>
            {alert.provider_name ? (
              <span className={s.doctor}>{alert.provider_name}</span>
            ) : (
              <span className={s.nobody}>
                <UserX size={14} strokeWidth={1.9} aria-hidden />
                No clinician
              </span>
            )}
            <span className={s.quiet}>
              {/* Where the alert has climbed to, in words. "Tier 2" means
                  nothing to somebody who has not read the policy. */}
              With the {alert.tier_label.toLowerCase()}
            </span>
          </span>

          <span className={s.time}>
            <span className={s.doctor}>
              {alert.resolved_at
                ? `Closed ${ago(alert.resolved_at)}`
                : `Waiting ${lasted(alert.raised_at)}`}
            </span>
            {next ? (
              <span className={next.overdue ? s.late : s.next}>
                {next.overdue ? "Past its deadline" : `Escalates ${next.text}`}
              </span>
            ) : (
              <span className={s.quiet}>Raised {day(alert.raised_at)}</span>
            )}
          </span>

          <ChevronDown
            size={18}
            strokeWidth={1.9}
            aria-hidden
            className={s.chevron}
          />
        </button>
        {answerable && <AnswerButton alertId={alert.id} />}
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            style={{ overflow: "hidden" }}
          >
            <AlertTrail alert={alert} isClinician={isClinician} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** What was measured, then why it matters, without saying the measure twice. */
function Reason({ text }: { text: string }) {
  const { found, why } = splitReason(text);
  return (
    <span className={s.reason}>
      {found}
      {why && <span className={s.quiet}>{why}</span>}
    </span>
  );
}

/** The answer itself, on the row, so nobody has to open anything to give it. */
function AnswerButton({ alertId }: { alertId: string }) {
  const acknowledge = useAcknowledgeAlert();
  const failed = acknowledge.error as Error | null;
  return (
    <div className={s.answer} data-alert-answer>
      <button
        type="button"
        className={`mc-btn ${s.ack}`}
        disabled={acknowledge.isPending}
        onClick={() => acknowledge.mutate(alertId)}
      >
        <Check size={17} strokeWidth={1.9} aria-hidden />
        {acknowledge.isPending ? "Acknowledging…" : "Acknowledge"}
      </button>
      {failed && (
        <p className={s.failed} role="alert">
          {failed.message}
        </p>
      )}
    </div>
  );
}

const EVENT_ICONS: Record<AlertEvent["kind"], LucideIcon> = {
  raised: BellRing,
  worsened: TrendingUp,
  escalated: MoveUpRight,
  notified: Send,
  acknowledged: Check,
  resolved: CircleCheck,
};

const EVENT_TONES: Partial<Record<AlertEvent["kind"], string>> = {
  raised: "high",
  worsened: "high",
  escalated: "ink",
  acknowledged: "lime",
  resolved: "green",
};

/** The record of who was told and when. Fetched only when a row is opened. */
function AlertTrail({
  alert,
  isClinician,
}: {
  alert: Alert;
  isClinician: boolean;
}) {
  const detail = useAlert(alert.id);
  const resolve = useResolveAlert();
  const events: AlertEvent[] = detail.data?.events ?? [];

  return (
    <div className={s.trail}>
      <section aria-label="What has happened">
        <h3 className={s.trailTitle}>What has happened</h3>
        {detail.isPending && (
          <Loader kind="pulse" label="Loading its history" />
        )}
        {detail.isError && (
          <div className="mc-alert mc-alert-error" role="alert">
            This alert&apos;s history could not be loaded. Refresh to try again.
          </div>
        )}
        {detail.isSuccess && (
          <ol className={s.steps}>
            {events.map((event) => {
              const Icon = EVENT_ICONS[event.kind] ?? BellRing;
              return (
                <li key={event.id}>
                  <span
                    className="mc-dot"
                    data-tone={EVENT_TONES[event.kind] ?? "soft"}
                    aria-hidden
                  >
                    <Icon size={16} strokeWidth={1.9} />
                  </span>
                  <div>
                    <div className={s.stepWhat}>
                      {event.kind_display}
                      {event.tier_label &&
                        `: ${event.tier_label.toLowerCase()}`}
                    </div>
                    {event.detail && (
                      <div className={s.stepDetail}>{event.detail}</div>
                    )}
                    <div className={s.quiet}>
                      {stamp(event.created_at)}
                      {event.actor_name && ` · ${event.actor_name}`}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section aria-label="What to do">
        <h3 className={s.trailTitle}>What to do</h3>

        {alert.ambulance_suggested && (
          <p className={s.advice}>
            This alert has climbed to the top of the ladder. An ambulance may be
            needed. Nothing is sent unless a person requests it.
          </p>
        )}
        {isClinician && alert.status === "open" && (
          <p className={s.advice}>
            Acknowledging stops the escalation ladder. It records that somebody
            has taken responsibility, not that the patient is well.
          </p>
        )}
        {!isClinician && alert.status !== "resolved" && (
          /* Not a permission notice for its own sake. Somebody has to answer
             this, and the useful thing to tell an administrator is who — and
             that an unanswered alert is a fact about cover, not clutter. */
          <p className={s.advice}>
            Answering an alert is a clinical act, so it is left to the
            {alert.provider_name
              ? ` clinician assigned to this patient, ${alert.provider_name}.`
              : " clinical team: nobody is assigned to this patient."}{" "}
            Alerts nobody answers keep climbing, and stay here.
          </p>
        )}
        {alert.status === "resolved" && (
          <p className={s.advice}>
            {alert.resolution_display || "Closed"}
            {alert.resolved_at && `, ${stamp(alert.resolved_at)}`}
          </p>
        )}

        {resolve.error && (
          <p className="mc-alert mc-alert-error" role="alert">
            {(resolve.error as Error).message}
          </p>
        )}

        <div className={s.actions}>
          {alert.ambulance_suggested && (
            <RequestAmbulanceButton
              patientId={alert.patient_id}
              name={alert.patient_name}
              alertId={alert.id}
            />
          )}
          {isClinician && alert.status !== "resolved" && (
            <>
              {(["recovered", "handled"] as const).map((resolution) => (
                <button
                  key={resolution}
                  type="button"
                  className="mc-btn mc-btn-ghost mc-btn-sm"
                  disabled={resolve.isPending}
                  onClick={() =>
                    resolve.mutate({ alertId: alert.id, resolution })
                  }
                >
                  Resolve — {resolution}
                </button>
              ))}
              {/* No "pregnancy ended" here: the API refuses it from a clinician
                  (an episode ends through the discharge, which itself refuses
                  while an alert is live), so the button only ever failed. */}
            </>
          )}
          <Link
            href={`/dashboard/patients/${alert.patient_id}`}
            className="mc-btn mc-btn-ghost mc-btn-sm"
          >
            Open patient
            <ArrowUpRight size={16} strokeWidth={1.9} aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
