"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion } from "motion/react";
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
import { AuthStage } from "@/shared/auth/AuthStage";
import f from "@/shared/auth/authForm.module.css";

const REMEMBERED_EMAIL_KEY = "momcare_remembered_email";

const MFA_THEME: MfaStepTheme = {
  heading: f.title,
  text: f.sub,
  input: f.input,
  button: f.cta,
  link: f.link,
  error: f.error,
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
    <AuthStage
      theme={ngoSide ? "ngo" : "hospital"}
      headline={
        ngoSide
          ? ["Every mother reached,", "wherever she lives"]
          : ["From her wrist to you,", "the moment it matters"]
      }
    >
      <div>
        {/* Portal switch: stays put while the form below changes. */}
        <div role="group" aria-label="Choose your portal" className={f.switch}>
          {[
            { ngo: false, label: "Healthcare", Icon: Stethoscope },
            { ngo: true, label: "NGO", Icon: HeartHandshake },
          ].map(({ ngo, label, Icon }) => (
            <button
              key={label}
              type="button"
              aria-pressed={ngoSide === ngo}
              onClick={() => selectPortal(ngo)}
              className={f.side}
            >
              {/* One thumb that slides to the chosen side. */}
              {ngoSide === ngo && (
                <motion.span
                  layoutId="portal-thumb"
                  className={f.thumb}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  aria-hidden
                />
              )}
              <span>
                <Icon size={17} strokeWidth={1.9} aria-hidden />
                {label}
              </span>
            </button>
          ))}
        </div>

        <div className={f.faces}>
          <div
            className={f.face}
            style={{ "--away": -1 } as CSSProperties}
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
              <form onSubmit={handleSubmit} noValidate className={f.form}>
                <div>
                  <h1 className={f.title}>Welcome back</h1>
                  <p className={f.sub}>
                    For hospital staff. Your administrator creates your account.
                  </p>
                </div>

                <div>
                  <label htmlFor="email" className={f.label}>
                    Email address
                  </label>
                  <div className={f.field}>
                    <Mail
                      size={19}
                      strokeWidth={1.8}
                      className={f.icon}
                      aria-hidden
                    />
                    <input
                      ref={emailRef}
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      placeholder="you@yourhospital.com"
                      required
                      className={f.input}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className={f.label}>
                    Password
                  </label>
                  <div className={f.field}>
                    <Lock
                      size={19}
                      strokeWidth={1.8}
                      className={f.icon}
                      aria-hidden
                    />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      required
                      className={`${f.input} ${f.hasReveal}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className={f.reveal}
                    >
                      {showPassword ? (
                        <EyeOff size={19} strokeWidth={1.8} aria-hidden />
                      ) : (
                        <Eye size={19} strokeWidth={1.8} aria-hidden />
                      )}
                    </button>
                  </div>
                </div>

                <div className={f.row}>
                  <label className={f.check}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember me
                  </label>
                  <Link href="/forgot-password" className={f.link}>
                    Forgot password?
                  </Link>
                </div>

                {error && (
                  <p role="alert" className={f.error}>
                    {error}
                  </p>
                )}
                {notice && (
                  <p role="status" className={f.notice}>
                    {notice}
                  </p>
                )}

                <button type="submit" disabled={loading} className={f.cta}>
                  {loading ? "Signing in…" : "Sign in"}
                </button>

                <p className={f.foot}>
                  New to MomCare?{" "}
                  <Link href="/register" className={f.link}>
                    Register your hospital
                  </Link>
                </p>

                <p className={f.quiet}>
                  <Lock size={14} strokeWidth={2} aria-hidden />
                  Each hospital sees only its own patients
                </p>
              </form>
            )}
          </div>
          <div
            className={f.face}
            style={{ "--away": 1 } as CSSProperties}
            aria-hidden={!ngoSide}
            inert={!ngoSide}
          >
            {ngoMounted && <NgoLoginForm />}
          </div>
        </div>
      </div>
    </AuthStage>
  );
}
