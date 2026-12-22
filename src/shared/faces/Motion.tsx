"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type MoveName =
  "walk" | "breathe" | "stretch" | "squat" | "tilt" | "swim";
export type MealName = "breakfast" | "lunch" | "dinner" | "snack" | "water";

type Props = (
  { kind: "move"; name: MoveName } | { kind: "meal"; name: MealName }
) & {
  size?: number;
  className?: string;
  /** Shown instead when the picture cannot be loaded. */
  fallback?: ReactNode;
};

/**
 * A short looping picture for the care plan: the mother doing an exercise, or
 * a meal. Decoration only, so it is hidden from screen readers; people who ask
 * for less motion get the first frame standing still.
 */
export function Motion({
  kind,
  name,
  size = 200,
  className,
  fallback = null,
}: Props) {
  const base = `/characters/${kind === "move" ? "moves" : "meals"}/${name}`;
  // The picture that failed, so a new name gets its own chance to load.
  const [failed, setFailed] = useState<string | null>(null);
  const missing = failed === base;
  const img = useRef<HTMLImageElement>(null);

  // The picture may have failed before React was ready to hear about it.
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth === 0) setFailed(base);
  }, [base]);

  if (missing) return <>{fallback}</>;
  return (
    <picture className={className}>
      <source
        media="(prefers-reduced-motion: reduce)"
        srcSet={`${base}-still.webp`}
      />
      <img
        ref={img}
        src={`${base}.webp`}
        alt=""
        aria-hidden
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFailed(base)}
      />
    </picture>
  );
}
