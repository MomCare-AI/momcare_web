/** A hospital staff member's own notifications (`/api/notifications/…`), as the server sends them. */
export interface NotificationTarget {
  /** alert | join_request | lab_review | document_extraction | device | patient | care_plan | appointment | medication */
  kind: string;
  id: string;
}

export interface StaffNotification {
  id: string;
  notification_type: string;
  notification_type_display: string;
  message: string;
  target: NotificationTarget | null;
  related_object_id: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface NotificationFilters {
  /** "" = every notification. */
  read: "" | "unread" | "read";
  page: number;
}

export interface NotificationPrefs {
  /** Always true: a High alert's email cannot be muted. */
  email_critical_alerts: boolean;
  email_non_critical: boolean;
  updated_at: string | null;
}
