import { Loader } from "@/shared/ui/Loader";

/** Shown while a patient's record is loading: her card's own place and size,
 *  with a heartbeat in it, so the page does not jump when she arrives. */
export function PatientDetailSkeleton() {
  return (
    <div className="mc-person-card mc-person-wait">
      <Loader kind="pulse" label="Opening the record" />
    </div>
  );
}
