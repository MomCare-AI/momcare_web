"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-8 overflow-hidden bg-[var(--bg)] px-6 py-10 text-center text-[var(--text)] antialiased">
      {/* Decorative wash behind the content: one soft warm glow, no motion. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[520px] w-[min(720px,140vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(242,120,92,0.10),transparent)]"
      />

      <Image
        src="/avatars/logo.png"
        alt="MomCare"
        width={180}
        height={44}
        className="h-9 w-auto object-contain"
      />

      <div className="flex max-w-[480px] flex-col items-center">
        {/* Was the brand coral (#f2785c) as text: 2.6:1 on the ivory ground.
            A darker coral keeps the colour and passes AA. */}
        <p className="mb-4 inline-flex items-center rounded-full border border-[rgba(242,120,92,0.32)] bg-[rgba(242,120,92,0.10)] px-3 py-1 font-[family-name:var(--font-display)] text-[13px] font-bold tracking-[0.02em] text-[#b4401f]">
          Something went wrong
        </p>
        <h1 className="mb-3 text-balance font-[family-name:var(--font-display)] text-[clamp(28px,4vw,40px)] font-bold leading-[1.15] tracking-[-0.02em]">
          That didn&apos;t load right
        </h1>
        <p className="max-w-[420px] text-pretty text-base leading-relaxed text-[var(--text-muted)]">
          Nothing was lost — try again, or head back to the homepage. If it
          keeps happening, let us know what you were doing when it broke.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex cursor-pointer items-center rounded-[10px] border-0 bg-[var(--primary)] px-7 py-3 font-[family-name:var(--font-display)] text-[15px] font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.1)] transition-[background-color,box-shadow,transform] duration-150 hover:bg-[var(--primary-dark)] hover:shadow-[0_6px_16px_rgba(70,98,232,0.28)] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] motion-reduce:transition-none motion-reduce:active:translate-y-0"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex items-center rounded-[10px] px-4 py-3 text-[15px] font-semibold text-[var(--primary-dark)] no-underline transition-colors duration-150 hover:bg-[rgba(70,98,232,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] motion-reduce:transition-none"
        >
          Back to home →
        </Link>
      </div>
    </div>
  );
}
