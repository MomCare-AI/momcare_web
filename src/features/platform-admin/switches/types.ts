/** Feature switches (`/api/platform-admin/features/…`), as the console serializers send them. */

/** One line of the catalogue: every key, locked ones too. */
export interface FeatureDef {
  key: string;
  label: string;
  description: string;
  /** A safety feature: never switchable. */
  locked: boolean;
  depends_on: string[];
  /** The global app rollout switch the feature also needs in her app, or null. */
  app_key: string | null;
  hospitals_switched_off: number;
}

/** One feature as one hospital has it. */
export interface HospitalFeature {
  key: string;
  label: string;
  description: string;
  locked: boolean;
  depends_on: string[];
  /** The stored switch; a locked one is always true. */
  enabled: boolean;
  /** `enabled` and every dependency on. */
  effective: boolean;
  /** Why it was last switched, blank if never. */
  reason: string;
  changed_at: string | null;
  changed_by?: string | null;
}

export interface HospitalFeatures {
  organization_id: string;
  organization_name: string;
  features: HospitalFeature[];
}
