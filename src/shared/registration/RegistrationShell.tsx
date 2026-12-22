"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Building2,
  ClipboardCheck,
  FileText,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react";

import { AuthStage } from "@/shared/auth/AuthStage";
import type { SceneStation } from "@/shared/auth/LifelineScene";
import styles from "./registration.module.css";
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

/** The picture for each step on the line, in order. */
const ICONS = {
  hospital: [UserRound, Building2, Phone, MapPin],
  ngo: [Building2, FileText, UserRound, ClipboardCheck],
};

/**
 * Shared chrome for MomCare's multi-step registration flows (hospital, NGO),
 * on the same page as sign-in: the steps are the stations on the line, and
 * each one you finish sends the "o" on to the next. The step you open slides
 * in from the direction you are travelling, and Back / Continue stay in reach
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
  const [seen, setSeen] = useState({ step, direction: 1, first: true });
  if (seen.step !== step) {
    setSeen({ step, direction: step > seen.step ? 1 : -1, first: false });
  }
  const direction = seen.direction;

  const stations: SceneStation[] = steps.map((s, i) => ({
    label: s.label,
    Icon: ICONS[ngo ? "ngo" : "hospital"][i % 4],
    tone: "white",
  }));

  return (
    <div className={`${className ?? ""} ${styles.stage}`}>
      <AuthStage
        theme={ngo ? "ngo" : "hospital"}
        steps={stations}
        step={step}
        headline={
          ngo
            ? ["Join as a verified NGO", "and reach more mothers"]
            : ["Bring MomCare to your", "hospital in four steps"]
        }
      >
        <div className={styles.wizard} data-first={seen.first ? "" : undefined}>
          {/* ── Progress ── */}
          <div className={styles.top}>
            <div className={styles.topRow}>
              <Link href="/" className={styles.home}>
                <ArrowLeft size={16} strokeWidth={1.9} aria-hidden />
                MomCare home
              </Link>
              {!isDone && (
                <span>
                  Step {step + 1} of {steps.length}
                </span>
              )}
            </div>
            <div className={styles.bars} aria-hidden>
              {steps.map((s, i) => (
                <span
                  key={s.id}
                  className={styles.bar}
                  data-on={i <= step ? "" : undefined}
                />
              ))}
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
                initial={
                  reduce || seen.first
                    ? false
                    : { opacity: 0, x: 36 * direction }
                }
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
