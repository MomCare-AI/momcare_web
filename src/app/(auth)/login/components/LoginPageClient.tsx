"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { clearAccessToken, logout, setAccessToken } from "@/core/api/authFetch";
import { clearQueryCache } from "@/core/query/queryClient";

import { API_BASE } from "@/core/api/apiBase";
import {
  MfaError,
  mfaChallengeFrom,
  verifyMfa,
  type MfaChallenge,
  type MfaInput,
} from "@/core/api/mfa";
import { MfaStep, type MfaStepTheme } from "@/shared/auth/MfaStep";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  HeartHandshake,
  Stethoscope,
} from "lucide-react";
import { NgoLoginForm } from "@/features/ngo/components/NgoLoginForm";

const REMEMBERED_EMAIL_KEY = "momcare_remembered_email";

const MFA_THEME: MfaStepTheme = {
  heading: "text-3xl font-bold text-slate-900 mb-2",
  text: "text-sm text-slate-500",
  input:
    "w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 tracking-widest tabular-nums hover:border-slate-300 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-[border-color,box-shadow,background-color] duration-150",
  button:
    "w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white shadow-sm transition-[background-color,box-shadow,transform] duration-150 hover:bg-blue-700 hover:shadow-md active:translate-y-px active:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:bg-slate-300 disabled:text-slate-700 disabled:shadow-none disabled:cursor-progress motion-reduce:transition-none motion-reduce:active:translate-y-0",
  link: "rounded font-medium text-blue-600 transition-colors duration-150 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2",
  error:
    "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700",
};

export function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  // A hospital still under review isn't a failed login — it's a status update,
  // so it gets its own calmer treatment rather than the red error style.
  // Every SessionExpiredError redirect across the app lands here with a
  // param — otherwise landing back on /login with no explanation reads as a
  // silent teleport, especially losing whatever was mid-way through being
  // filled in on the page that bounced here.
  const [notice, setNotice] = useState<string | null>(() =>
    searchParams.get("idle") === "1"
      ? "You were signed out after a period of inactivity, to protect patient data. Please sign in again."
      : searchParams.get("expired") === "1"
        ? "Your session expired. Please sign in again — anything you were filling in on the previous page was not saved."
        : null
  );
  const [loading, setLoading] = useState(false);
  // Set once the password was right and the account asks for a code too.
  const [challenge, setChallenge] = useState<MfaChallenge | null>(null);
  // `?portal=ngo` (used by the NGO password-recovery pages) opens on the NGO side.
  const [ngoSide, setNgoSide] = useState(
    () => searchParams.get("portal") === "ngo"
  );
  // The NGO form only mounts once someone asks for it, so a password manager
  // never sees (or fills) a hidden second login form on the hospital view.
  const [ngoMounted, setNgoMounted] = useState(
    () => searchParams.get("portal") === "ngo"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  // Remembers only the email — never the password or session — by writing
  // straight to the DOM rather than a controlled value, the same reason the
  // submit handler reads FormData directly: a value+onChange input fights
  // a password manager's own autofill.
  useEffect(() => {
    const saved = localStorage.getItem(REMEMBERED_EMAIL_KEY);
    if (saved && emailRef.current) {
      emailRef.current.value = saved;
      setRememberMe(true);
    }
  }, []);

  const selectPortal = (ngo: boolean) => {
    if (ngo) setNgoMounted(true);
    setNgoSide(ngo);
  };

  /** Keeps the session, unless it belongs to a platform admin (who has their own door). */
  const acceptSession = async (data: {
    access: string;
    user?: { role_code?: string; portal?: string };
  }) => {
    // Platform admins have their own sign-in. They get the same message as a
    // wrong password here, and the session the server just opened is revoked.
    if (data.user?.role_code === "platform_admin") {
      setAccessToken(data.access);
      await logout();
      clearAccessToken();
      setChallenge(null);
      setError("Invalid email or password.");
      return;
    }

    // Review batch 41: only a hospital account belongs past this door. An NGO
    // admin who forgot the toggle, or an app-only account (patient, family,
    // field worker), was sent to /dashboard and its "not attached to a
    // hospital" dead end, the session left open. Say where it signs in instead.
    const portal = data.user?.portal;
    if (portal && portal !== "hospital") {
      setAccessToken(data.access);
      await logout();
      clearAccessToken();
      setChallenge(null);
      setError(
        portal === "ngo"
          ? "This is an NGO account. Choose NGO above, then sign in."
          : "This account signs in on the MomCare mobile app, not the web portal."
      );
      return;
    }

    // Belt and braces. Signing out clears the cache, but not every route into
    // this page goes through it - an expired session, a bookmarked /login, or
    // a second person using the same browser all arrive here directly.
    clearQueryCache();
    setAccessToken(data.access);
    router.push("/dashboard");
  };

  const handleCode = async (input: MfaInput) => {
    if (!challenge) return;
    setError(null);
    setLoading(true);
    try {
      await acceptSession(
        (await verifyMfa(challenge, input)) as { access: string }
      );
    } catch (err) {
      // A spent or expired token means the password step starts again.
      if (err instanceof MfaError && err.restart) setChallenge(null);
      setError(err instanceof Error ? err.message : "That code is not valid.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    // Read the fields themselves rather than React state. A password manager
    // filling this form on page load sets the DOM value without firing the
    // events React listens for, so state would still be empty while the boxes
    // visibly hold the right credentials - and the user is told their own
    // saved password is wrong.
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }

    if (rememberMe) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.org_status) {
          setNotice(data.detail);
        } else {
          setError(data.detail ?? "Invalid email or password.");
        }
        return;
      }

      const next = mfaChallengeFrom(data);
      if (next) {
        setChallenge(next);
        return;
      }

      await acceptSession(data);
    } catch {
      setError(
        "Could not connect to server. Make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
      {/* ── Left: brand panel — full-bleed photo, heavy overlay ────────── */}
      <section className="relative w-full md:w-[40%] min-h-[320px] md:h-full flex-shrink-0 flex flex-col justify-center p-8 md:p-12 overflow-hidden">
        <Image
          src="/images/hero-prenatal-checkup.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 900px) 100vw, 40vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-blue-900/85" />

        {/* Logo up top, headline + pillars below — stacked in normal flow
            so nothing overlaps, the whole block centered as a group. */}
        <div className="relative z-10 flex flex-col items-center text-center gap-10">
          <Image
            src="/avatars/logo.png"
            alt="MomCare"
            width={256}
            height={171}
            className="w-40 md:w-48 h-auto"
            priority
          />

          <div className="flex flex-col items-center gap-8">
            <div className="flex flex-col items-center">
              <h2 className="max-w-[15ch] text-4xl md:text-5xl font-bold tracking-tight text-white mb-4 text-balance">
                Every reading, <span className="text-blue-200">watched</span>.
              </h2>
              <p className="max-w-[36ch] text-sm leading-relaxed text-blue-100">
                Continuous vitals, graded risk, and an escalation ladder that
                keeps climbing until someone answers.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
              {[
                { k: "Continuous", v: "Vitals from wearables" },
                { k: "Graded", v: "Risk on every reading" },
                { k: "Escalating", v: "Until someone answers" },
              ].map((item) => (
                <div key={item.k} className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-white">
                    {item.k}
                  </span>
                  <span className="text-[10.5px] leading-tight text-blue-100">
                    {item.v}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Right: authentication form ───────────────────────────────── */}
      <section className="flex-1 flex items-center justify-center px-6 py-10 sm:p-8 lg:p-16 md:min-h-screen bg-white">
        <div className="w-full max-w-md">
          {/* Portal switch: stays put while the card below flips. */}
          <div
            role="group"
            aria-label="Choose your portal"
            // Explicit radii: the theme defines --radius-lg as 26px, so `rounded-lg`
            // would make pills. Inner radius = outer radius minus the 4px padding.
            className="mb-8 grid grid-cols-2 gap-1 rounded-[14px] bg-slate-100 p-1"
          >
            {[
              {
                ngo: false,
                label: "Healthcare",
                Icon: Stethoscope,
                active: "bg-blue-600 text-white shadow-sm",
                ring: "focus-visible:ring-blue-600",
              },
              {
                ngo: true,
                label: "NGO",
                Icon: HeartHandshake,
                active: "bg-teal-600 text-white shadow-sm",
                ring: "focus-visible:ring-teal-600",
              },
            ].map(({ ngo, label, Icon, active, ring }) => (
              <button
                key={label}
                type="button"
                aria-pressed={ngoSide === ngo}
                onClick={() => selectPortal(ngo)}
                className={`flex items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 text-sm font-semibold transition-[background-color,color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-100 ${ring} ${
                  ngoSide === ngo
                    ? active
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon size={16} aria-hidden />
                {label}
              </button>
            ))}
          </div>

          {/* One card, two faces: hospital staff (front) and NGO (back). */}
          <div style={{ perspective: 1400 }}>
            <div
              className="grid transition-transform duration-700 ease-in-out motion-reduce:transition-none"
              style={{
                transformStyle: "preserve-3d",
                transform: ngoSide ? "rotateY(180deg)" : "none",
              }}
            >
              <div
                style={{ gridArea: "1 / 1", backfaceVisibility: "hidden" }}
                aria-hidden={ngoSide}
                inert={ngoSide}
              >
                {challenge ? (
                  <MfaStep
                    theme={MFA_THEME}
                    busy={loading}
                    error={error}
                    onSubmit={handleCode}
                    onBack={() => {
                      setChallenge(null);
                      setError(null);
                    }}
                  />
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="w-full max-w-md space-y-6"
                  >
                    <div>
                      <span className="block text-xs font-semibold uppercase tracking-wider text-blue-600 mb-3">
                        Clinical Access
                      </span>
                      <h1 className="text-3xl font-bold text-slate-900 mb-2">
                        Sign in
                      </h1>
                      <p className="text-sm text-slate-500">
                        For registered hospital staff. Your account is created
                        by your hospital administrator.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2"
                      >
                        Email address
                      </label>
                      <div className="relative">
                        <Mail
                          size={17}
                          strokeWidth={2}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          aria-hidden
                        />
                        <input
                          ref={emailRef}
                          id="email"
                          name="email"
                          type="email"
                          autoComplete="username"
                          placeholder="owner@yourhospital.com"
                          required
                          className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-[border-color,box-shadow,background-color] duration-150"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="password"
                        className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock
                          size={17}
                          strokeWidth={2}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          aria-hidden
                        />
                        <input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="••••••••"
                          required
                          className="w-full pl-11 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-[border-color,box-shadow,background-color] duration-150"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                        >
                          {showPassword ? (
                            <EyeOff size={17} strokeWidth={2} aria-hidden />
                          ) : (
                            <Eye size={17} strokeWidth={2} aria-hidden />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-slate-600">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 text-blue-600 accent-blue-600 focus:ring-blue-600"
                        />
                        Remember me
                      </label>
                      <Link
                        href="/forgot-password"
                        className="rounded text-sm font-medium text-blue-600 transition-colors duration-150 hover:text-blue-700 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                      >
                        Forgot password?
                      </Link>
                    </div>

                    {error && (
                      <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                      </p>
                    )}
                    {notice && (
                      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        {notice}
                      </p>
                    )}

                    <div>
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-xl bg-blue-600 py-3.5 font-semibold text-white shadow-sm transition-[background-color,box-shadow,transform] duration-150 hover:bg-blue-700 hover:shadow-md active:translate-y-px active:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:bg-slate-300 disabled:text-slate-700 disabled:shadow-none disabled:cursor-progress motion-reduce:transition-none motion-reduce:active:translate-y-0"
                      >
                        {loading ? "Signing in…" : "Sign in"}
                      </button>

                      <div className="flex items-center justify-center gap-2 text-xs text-slate-500 mt-4">
                        <Lock size={12} strokeWidth={2.25} aria-hidden />
                        <span>Row-Level Security · Tenant-Isolated Data</span>
                      </div>
                    </div>

                    <p className="pt-6 border-t border-slate-200 text-sm text-slate-500">
                      Registering a hospital for the first time?{" "}
                      <Link
                        href="/register"
                        className="rounded font-semibold text-blue-600 underline-offset-4 transition-colors duration-150 hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                      >
                        Apply for access
                      </Link>
                    </p>
                  </form>
                )}
              </div>
              <div
                style={{
                  gridArea: "1 / 1",
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
                aria-hidden={!ngoSide}
                inert={!ngoSide}
              >
                {ngoMounted && <NgoLoginForm />}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
