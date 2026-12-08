/** Shapes the NGO supplies endpoints send (checked against the backend's payload builders). */

export type Category =
  | "ifa_tablets"
  | "calcium"
  | "ors"
  | "clean_delivery_kit"
  | "test_strips"
  | "other";

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "ifa_tablets", label: "Iron-folic acid tablets" },
  { value: "calcium", label: "Calcium tablets" },
  { value: "ors", label: "Oral rehydration salts" },
  { value: "clean_delivery_kit", label: "Clean delivery kit" },
  { value: "test_strips", label: "Test strips" },
  { value: "other", label: "Other" },
];

export interface SupplyItem {
  id: string;
  name: string;
  category: Category;
  category_label: string;
  unit: string;
  reorder_level: number;
  on_hand: number;
  low_stock: boolean;
  description: string;
  is_active: boolean;
  deactivated_at: string | null;
  deactivation_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupplyInput {
  name: string;
  category: Category;
  unit: string;
  reorder_level: number;
  description: string;
}

export type MovementKind =
  "receive" | "distribute" | "to_camp" | "expire" | "adjust";

export const MOVEMENT_KINDS: { value: MovementKind; label: string }[] = [
  { value: "receive", label: "Received" },
  { value: "distribute", label: "Given to a woman" },
  { value: "to_camp", label: "Taken to a camp and handed out there" },
  { value: "expire", label: "Expired, removed from stock" },
  { value: "adjust", label: "Adjusted (a recount or a correction)" },
];

export interface Movement {
  id: string;
  item_id: string;
  kind: MovementKind;
  kind_label: string;
  quantity: number;
  /** Signed: what the stock changed by. */
  change: number;
  batch_number: string | null;
  expiry_date: string | null;
  camp: { id: string; title: string } | null;
  member: { id: string; name: string } | null;
  home_visit_id: string | null;
  note: string;
  recorded_by: { id: string; name: string };
  recorded_via: "ngo_portal" | "field_app";
  occurred_at: string;
  created_at: string;
}

export interface MovementInput {
  kind: MovementKind;
  quantity: number;
  batch_number: string;
  expiry_date: string | null;
  camp: string | null;
  member: string | null;
  note: string;
}

export interface SupplyFilters {
  category: string;
  /** "true" | "false" | "all". */
  active: string;
  lowOnly: boolean;
}
