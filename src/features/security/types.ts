/** Two-step sign-in (`/api/auth/mfa/…`), as the server sends it. */
export interface MfaStatus {
  enabled: boolean;
  /** A secret was made but no code has confirmed it yet. */
  pending_setup: boolean;
  confirmed_at: string | null;
  recovery_codes_remaining: number;
  /** The platform insists on it for this role (it can then not be turned off). */
  required: boolean;
  this_session_verified: boolean;
}

/** Shown once, when enrolment starts: the secret is never sent again. */
export interface MfaSetup {
  secret: string;
  provisioning_uri: string;
  issuer: string;
  account_name: string;
  digits: number;
  period: number;
  algorithm: string;
}

/** Ten single-use codes, shown once. */
export interface RecoveryCodes {
  recovery_codes: string[];
  detail?: string;
}

/** One sign-in of this account (`GET /api/auth/sessions/`): a device, not a person. */
export interface AuthSession {
  id: string;
  client_type: "web" | "mobile";
  device_name: string;
  platform: "android" | "ios" | "web" | "other";
  app_version: string;
  user_agent: string;
  created_at: string;
  last_used_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  /** The session of the token making the call. */
  is_current: boolean;
  revoked_at: string | null;
  revoked_reason: string;
}

export interface SessionsPage {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: AuthSession[];
}

export interface SessionsRevoked {
  detail: string;
  revoked: number;
  kept_current: boolean;
}
