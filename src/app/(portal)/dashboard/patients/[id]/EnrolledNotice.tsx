import { CheckCircle2 } from "lucide-react";

/**
 * The line shown once, right after enrolment. The enrolment form has no MRN
 * field, so most patients have none yet: the sentence used to end
 * "medical record number ." (local end-to-end run, 17 Dec 2026).
 */
export function EnrolledNotice({
  fullName,
  mrn,
}: {
  fullName: string;
  mrn: string | null | undefined;
}) {
  const number = mrn?.trim();
  return (
    <p className="mc-alert mc-alert-success" style={{ marginBottom: 16 }}>
      <CheckCircle2 size={15} strokeWidth={2} aria-hidden />
      {number ? (
        <>
          {fullName} enrolled — medical record number <strong>{number}</strong>.
        </>
      ) : (
        <>{fullName} enrolled.</>
      )}
    </p>
  );
}
