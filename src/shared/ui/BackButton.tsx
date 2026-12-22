"use client";

import { createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * A back arrow for any child/detail page reached by drilling in from a
 * list (patient detail, and any future nested route) — `router.back()`
 * returns to wherever the user actually came from, including whatever tab
 * or filter state that page was on, which a fixed `href` link can't do.
 */
/**
 * What every Back on the page should say instead of its own label, when the
 * shell knows better where the previous page really is (null: keep the label).
 */
export const BackLabelContext = createContext<string | null>(null);

export function BackButton({
  label = "Back",
  onBeforeBack,
}: {
  label?: string;
  /** Return `false` to block the default `router.back()` — e.g. to show a
   *  confirm/save prompt first and navigate later once that resolves.
   *  Anything else (including no return value) lets navigation proceed. */
  onBeforeBack?: () => boolean | void;
}) {
  const router = useRouter();
  const shown = useContext(BackLabelContext) ?? label;
  return (
    <button
      type="button"
      className="mc-pagehead-back"
      onClick={() => {
        if (onBeforeBack && onBeforeBack() === false) return;
        router.back();
      }}
      aria-label={shown}
    >
      <ArrowLeft size={17} strokeWidth={2} aria-hidden />
      {shown}
    </button>
  );
}
