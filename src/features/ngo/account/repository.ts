import { ngoListAll, ngoRequest } from "../api";
import type {
  InvitedMember,
  MemberInvite,
  NgoMember,
  NgoNotificationPrefs,
  NgoProfile,
  NgoSettings,
  ProfileEdit,
  ServiceArea,
} from "./types";

/** The NGO's own organisation: profile, team, areas and the caller's alerts. */
export const accountRepository = {
  getSettings: () => ngoRequest<NgoSettings>("/settings/"),

  /** Contact details only; the name and registration are changed by MomCare. */
  updateProfile: (edit: ProfileEdit) =>
    ngoRequest<NgoProfile>("/profile/", { method: "PATCH", body: edit }),

  listMembers: () => ngoListAll<NgoMember>("/members/"),

  inviteMember: (invite: MemberInvite) =>
    ngoRequest<InvitedMember>("/members/", {
      method: "POST",
      body: {
        ...invite,
        // Blank phone stays out: the server stores NULL, never an empty string.
        phone: invite.phone.trim() || undefined,
      },
    }),

  resendInvite: (id: string) =>
    ngoRequest<{ detail: string; email_sent: boolean }>(
      `/members/${id}/resend-invite/`,
      { method: "POST", body: {} }
    ),

  deactivateMember: (id: string) =>
    ngoRequest<NgoMember & { sessions_ended: number }>(
      `/members/${id}/deactivate/`,
      { method: "POST", body: {} }
    ),

  reactivateMember: (id: string) =>
    ngoRequest<NgoMember>(`/members/${id}/reactivate/`, {
      method: "POST",
      body: {},
    }),

  listServiceAreas: () =>
    ngoListAll<ServiceArea>("/service-areas/?include_inactive=true"),

  addServiceArea: (area: {
    country_code: string;
    admin1: number;
    admin2: number | null;
  }) =>
    ngoRequest<ServiceArea>("/service-areas/", { method: "POST", body: area }),

  removeServiceArea: (id: string) =>
    ngoRequest<ServiceArea>(`/service-areas/${id}/`, { method: "DELETE" }),

  getPreferences: () =>
    ngoRequest<NgoNotificationPrefs>("/notification-preferences/"),

  savePreferences: (muted: string[]) =>
    ngoRequest<NgoNotificationPrefs>("/notification-preferences/", {
      method: "PATCH",
      body: { muted_in_app_types: muted },
    }),
};
