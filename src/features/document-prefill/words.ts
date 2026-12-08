import type { PrefillPurpose } from "./types";

export const LIMIT_BYTES = 10 * 1024 * 1024;
export const ACCEPT = ".jpg,.jpeg,.png,.webp,.pdf";
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export const PURPOSE_TEXT: Record<
  PrefillPurpose,
  { title: string; choose: string; hint: string }
> = {
  id_document: {
    title: "Fill in from her ID card",
    choose: "Choose a photo or scan of her ID card",
    hint: "Name, date of birth, national ID, phone and address are read from it.",
  },
  pregnancy_record: {
    title: "Fill in from a pregnancy record",
    choose: "Choose a photo or scan of her record",
    hint: "Dates, gravida and para, blood group, history and the first lab values are read from it.",
  },
};

export const ALWAYS_CHECK =
  "The reader can make mistakes. Check every value you use against the document. Nothing is saved until you press Save on the last step.";

export const KEEP_COPY_LABEL =
  "She agrees to a copy of this document being kept in her record";
export const KEEP_COPY_HINT =
  "Only tick this if she agreed. If it is not ticked, the file is deleted when you save, and a file that is never saved is deleted after 24 hours.";

export const NOTHING_READ =
  "Nothing could be read from this document. Type the details in by hand, or try a clearer photo.";
export const READ_FAILED =
  "The document could not be read. Type the details in by hand, or try another file.";

/** A reason to refuse the file before it leaves the browser; the server checks the bytes again. */
export function fileProblem(file: File | null): string | null {
  if (!file) return "Choose the document first.";
  if (file.size === 0) return "That file is empty.";
  if (!TYPES.includes(file.type)) return "Use a JPEG, PNG, WebP or PDF file.";
  if (file.size > LIMIT_BYTES) return "That file is larger than 10 MB.";
  return null;
}

/** How sure the reader was, in words a person can use: never just a percentage. */
export function confidenceText(
  confidence: number,
  needsAttention: boolean
): string {
  if (needsAttention) return "Check carefully";
  return confidence >= 0.9 ? "Clear" : "Fairly clear";
}

export function appliedText(count: number): string {
  return count === 0
    ? "Nothing was filled in."
    : `${count} ${count === 1 ? "value was" : "values were"} filled in. Check each against the document.`;
}
