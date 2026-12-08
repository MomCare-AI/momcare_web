/** The NGO's own card (`GET /api/ngo/profile/`). */
export interface NgoProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  website: string;
  country_code: string;
  province: string | null;
  district: string | null;
  address: string;
  registration_number: string;
  status: string;
  status_label: string;
  badge: string | null;
  verified_at: string | null;
}

export interface MutableType {
  type: string;
  label: string;
}

export interface NgoNotificationPrefs {
  muted_in_app_types: string[];
  mutable_types: MutableType[];
}

export interface NgoSettings {
  profile: NgoProfile;
  profile_editable: boolean;
  notification_preferences: NgoNotificationPrefs;
  members: {
    active: number;
    deactivated: number;
    can_manage: boolean;
  };
}

export type MemberRole = "ngo_admin" | "ngo_coordinator" | "ngo_field_worker";

export interface NgoMember {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  role: string;
  role_name: string | null;
  is_active: boolean;
  invite_pending: boolean;
  last_login: string | null;
  created_at: string;
}

export interface InvitedMember extends NgoMember {
  email_sent: boolean;
  email_status: string;
}

export interface MemberInvite {
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: MemberRole;
}

export interface ServiceArea {
  id: string;
  country_code: string;
  admin1: number;
  admin1_name: string;
  admin2: number | null;
  admin2_name: string | null;
  label: string;
  is_active: boolean;
}

export interface ProfileEdit {
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
}
