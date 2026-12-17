import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you're looking for doesn't exist or has moved.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-8 overflow-hidden bg-[var(--bg)] px-6 py-10 text-center text-[var(--text)] antialiased">
      {/* Decorative wash behind the content: one soft brand glow, no motion. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[520px] w-[min(720px,140vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(70,98,232,0.10),transparent)]"
      />

      <Image
        src="/avatars/logo.png"
        alt="MomCare"
        width={180}
        height={44}
        className="h-9 w-auto object-contain"
      />

      <div className="flex max-w-[480px] flex-col items-center">
        <p className="mb-4 inline-flex items-center rounded-full border border-[rgba(70,98,232,0.22)] bg-[rgba(70,98,232,0.08)] px-3 py-1 font-[family-name:var(--font-display)] text-[13px] font-bold tracking-[0.04em] text-[#3b56d4] tabular-nums">
          404
        </p>
        <h1 className="mb-3 text-balance font-[family-name:var(--font-display)] text-[clamp(28px,4vw,40px)] font-bold leading-[1.15] tracking-[-0.02em]">
          This page doesn&apos;t exist
        </h1>
        <p className="max-w-[420px] text-pretty text-base leading-relaxed text-[var(--text-muted)]">
          The link may be out of date, or the page may have moved. Check the
          address, or head back to somewhere that does exist.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center rounded-[10px] bg-[var(--primary)] px-7 py-3 font-[family-name:var(--font-display)] text-[15px] font-semibold text-white no-underline shadow-[0_1px_2px_rgba(15,23,42,0.1)] transition-[background-color,box-shadow,transform] duration-150 hover:bg-[var(--primary-dark)] hover:shadow-[0_6px_16px_rgba(70,98,232,0.28)] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] motion-reduce:transition-none motion-reduce:active:translate-y-0"
        >
          Back to home
        </Link>
        <Link
          href="/login"
          className="inline-flex items-center rounded-[10px] px-4 py-3 text-[15px] font-semibold text-[var(--primary-dark)] no-underline transition-colors duration-150 hover:bg-[rgba(70,98,232,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] motion-reduce:transition-none"
        >
          Sign in →
        </Link>
      </div>
    </div>
  );
}
