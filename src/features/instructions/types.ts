/** One-way notes from the care team to a patient: `/api/pregnancies/{id}/instructions/…`. She reads them in her app and cannot reply. */

export type InstructionCategory =
  "care_advice" | "medicine_reminder" | "diet_note" | "other";

export interface Instruction {
  id: string;
  pregnancy_id: string;
  category: InstructionCategory;
  category_display: string;
  text: string;
  created_by_name: string;
  created_at: string;
  /** When she first opened it in the app. */
  read_at: string | null;
  is_active: boolean;
  deactivated_at: string | null;
}
