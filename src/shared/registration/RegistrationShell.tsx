"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";

import { AuthStage } from "@/shared/auth/AuthStage";
import stage from "@/shared/auth/authStage.module.css";
import type { RegistrationStep } from "./RegistrationStepper";

/** Every step's <form> uses this id so the shell's bar can submit it. */
export const REGISTRATION_FORM_ID = "hw-step-form";

interface Props {
  steps: RegistrationStep[];
  /** 0-based current step; `steps.length` or more means the flow is finished. */
  step: number;
  onBack: () => void;
  isSubmitting: boolean;
  submitError: string | null;
  /** Label of the button on the last step. */
  finalActionLabel?: string;
  footer?: React.ReactNode;
  /** Extra class on the page root, e.g. `hw-theme-ngo` to recolour the flow. */
  className?: string;
  /** The current step's form, or the success screen once finished. */
  children: React.ReactNode;
}

const ROW = 56;
const SWING = 60;
const DOT = 32;

/** The steps, each on its own bend of a zig-zag line that fills in as the
 *  application moves along it (a heartbeat trace, the thing MomCare watches). */
function StepPath({
  steps,
  step,
  isDone,
  reduce,
}: {
  steps: RegistrationStep[];
  step: number;
  isDone: boolean;
  reduce: boolean;
}) {
  const xs = steps.map((_, i) => DOT / 2 + (i % 2) * SWING);
  const points = steps.map((_, i) => `${xs[i]} ${ROW / 2 + i * ROW}`);
  const d = `M${points.join(" L")}`;
  const progress =
    steps.length < 2 ? 1 : isDone ? 1 : Math.min(1, step / (steps.length - 1));

  return (
    <ol
      className={stage.steps}
      aria-label="Application steps"
      style={{ height: steps.length * ROW }}
    >
      <svg
        className={stage.stepsLine}
        width={DOT + SWING + 4}
        height={steps.length * ROW}
        aria-hidden
      >
        <path className={stage.stepsBase} d={d} />
        <motion.path
          className={stage.stepsDone}
          d={d}
          pathLength={1}
          strokeDasharray={1}
          initial={false}
          animate={{ strokeDashoffset: 1 - progress }}
          transition={{ duration: reduce ? 0 : 0.7, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      {steps.map((s, i) => {
        const done = isDone || i < step;
        const active = !isDone && i === step;
        return (
          <li
            key={s.id}
            className={`${stage.step} ${done ? stage.stepDone : ""} ${active ? stage.stepActive : ""}`}
            style={{ paddingLeft: xs[i] - DOT / 2 }}
            aria-current={active ? "step" : undefined}
          >
            <span className={stage.stepDot}>
              {done ? <Check size={15} strokeWidth={3} aria-hidden /> : s.id}
            </span>
            {s.label}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Shared chrome for MomCare's multi-step registration flows (hospital, NGO),
 * on the same animated stage as sign-in: the steps are listed on the brand
 * panel (the current one pulses, finished ones tick), the form sits on the
 * white side with a progress bar above it, the step you open slides in from
 * the direction you are travelling, and a fixed Back / Continue bar sits
 * below. Steps own their own forms and validation.
 */
export function RegistrationShell({
  steps,
  step,
  onBack,
  isSubmitting,
  submitError,
  finalActionLabel = "Submit application",
  footer,
  className,
  children,
}: Props) {
  const reduce = useReducedMotion();
  const isDone = step >= steps.length;
  const ngo = className?.includes("hw-theme-ngo") ?? false;

  // Which way the user just moved, so the next step slides in from there.
  // Adjusted while rendering (React's own pattern for state derived from a
  // changing prop) rather than read from a ref.
  const [seen, setSeen] = useState({ step, direction: 1 });
  if (seen.step !== step) {
    setSeen({ step, direction: step > seen.step ? 1 : -1 });
  }
  const direction = seen.direction;

  const percent = isDone ? 100 : ((step + 1) / steps.length) * 100;

  return (
    <div className={className}>
      <AuthStage
        tall
        theme={ngo ? "ngo" : "hospital"}
        eyebrow={ngo ? "Apply" : "Get started"}
        headline={
          ngo ? (
            <>
              Join as a verified <span>NGO</span>.
            </>
          ) : (
            <>
              Bring MomCare to <span>your hospital</span>.
            </>
          )
        }
        body={
          ngo
            ? "Tell us about your organisation. The MomCare team reviews every application and its documents before an account opens."
            : "Apply in a few short steps. The MomCare team reviews every application before an account opens."
        }
        aside={
          <StepPath
            steps={steps}
            step={step}
            isDone={isDone}
            reduce={!!reduce}
          />
        }
      >
        <div className={stage.wizardBody}>
          {/* ── Progress ── */}
          <div className={stage.wizardTop}>
            <div className={stage.wizardTopRow}>
              <Link href="/" className="hover:underline">
                ← MomCare home
              </Link>
              {!isDone && (
                <span>
                  Step {step + 1} of {steps.length}
                </span>
              )}
            </div>
            <div className={stage.progress} aria-hidden>
              <motion.div
                className={stage.progressFill}
                initial={false}
                animate={{ scaleX: percent / 100 }}
                transition={{
                  duration: reduce ? 0 : 0.6,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            </div>
          </div>

          {/* ── Main form area ── */}
          <main className="hw-main">
            {/* Scrollable fields area */}
            <div className="hw-scroll-area">
              {/* The new step replaces the old one at once and slides in from
                  the side you are heading to. No exit animation:
                  AnimatePresence mode="wait" kept the old step on screen until
                  its exit finished, and when that never happened (a busy
                  machine, 10 Dec 2026) the screen stayed on Step 2's form
                  under "Step 1 of 4". */}
              <motion.div
                key={step}
                className="hw-content"
                initial={reduce ? false : { opacity: 0, x: 36 * direction }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                {children}
              </motion.div>
            </div>

            {/* Fixed bottom action bar — outside the scroll area so it never scrolls */}
            {!isDone && (
              <div className="hw-actions-wrap">
                {submitError && (
                  <div className="hw-error-banner" role="alert">
                    {submitError}
                  </div>
                )}
                <div className="hw-actions">
                  {step > 0 && (
                    <button
                      type="button"
                      onClick={onBack}
                      disabled={isSubmitting}
                      className="hw-btn-ghost"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                      >
                        <path
                          d="M13 8H3M7 12l-4-4 4-4"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Back
                    </button>
                  )}
                  <button
                    type="submit"
                    form={REGISTRATION_FORM_ID}
                    disabled={isSubmitting}
                    className="hw-btn-primary"
                  >
                    {isSubmitting
                      ? "Submitting…"
                      : step === steps.length - 1
                        ? finalActionLabel
                        : "Continue"}
                    {!isSubmitting && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                      >
                        <path
                          d="M3 8h10M9 4l4 4-4 4"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            )}
          </main>

          {/* ── Footer ── */}
          {!isDone && footer}
        </div>
      </AuthStage>
    </div>
  );
}
