"use client";

import { useEffect, useState } from "react";

/** What the reader is doing, one line at a time, so the wait reads as work, not a stall. */
const STEPS = [
  "Reading the photo",
  "Finding the test names",
  "Matching each value to its unit",
  "Picking out her vital signs",
  "Lining up the reference ranges",
];

/** The fields that fill in as the scan passes: the ones a clinician checks first. */
const FIELDS = ["Haemoglobin", "Glucose", "Blood pressure", "Pulse"];

/**
 * Shown while the OCR worker has the report (seen 10 Dec 2026: the panel was an
 * empty form under a grey note, which looked broken). A page with a scan line
 * passing down it, the values filling in beside it, and a heartbeat under them,
 * in the portal's colours; motion stops under prefers-reduced-motion (portal.css).
 * The real values replace it as soon as the reading lands; typing them by hand
 * stays one click away.
 */
export function ReadingReport({
  text,
  onTypeInstead,
}: {
  text: string;
  onTypeInstead?: () => void;
}) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = window.setInterval(
      () => setStep((s) => (s + 1) % STEPS.length),
      2200
    );
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="mc-reading">
      <div className="mc-reading-stage" aria-hidden>
        <div className="mc-reading-page">
          <span className="mc-reading-head" />
          {[78, 62, 70, 54, 66, 48].map((w, i) => (
            <span
              key={i}
              className="mc-reading-line"
              style={{ width: `${w}%` }}
            />
          ))}
          <span className="mc-reading-scan" />
        </div>
        <ul className="mc-reading-fields">
          {FIELDS.map((f, i) => (
            <li
              key={f}
              className="mc-reading-field"
              style={{ animationDelay: `${0.5 + i * 0.55}s` }}
            >
              <span className="mc-reading-dot" />
              <span className="mc-reading-name">{f}</span>
              <span className="mc-reading-value" />
            </li>
          ))}
        </ul>
      </div>
      <svg
        className="mc-reading-pulse"
        viewBox="0 0 240 32"
        aria-hidden
        preserveAspectRatio="none"
      >
        <path d="M0 16 H70 L80 16 L88 4 L98 28 L106 10 L112 16 H240" />
      </svg>
      <p className="mc-reading-step" aria-live="polite">
        {STEPS[step]}…
      </p>
      <p className="mc-reading-text" role="status">
        {text}
      </p>
      {onTypeInstead && (
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={onTypeInstead}
        >
          Type the values myself
        </button>
      )}
    </div>
  );
}
