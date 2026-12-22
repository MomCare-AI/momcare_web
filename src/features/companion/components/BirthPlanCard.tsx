"use client";

import { useState } from "react";
import { MapPin, PackageCheck, Users } from "lucide-react";

import { formatZoned } from "@/shared/lib/zoned";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import { useBirthPlan } from "../hooks";
import {
  CHANGED_AFTER_REVIEW,
  OFF,
  ambulanceText,
  isFeatureOff,
  moneyText,
  personText,
  placeText,
  reviewText,
} from "../words";
import { ReviewModal } from "./ReviewModal";
import s from "./companion.module.css";

/** What she plans for the birth, as she wrote it in her app. Staff read it; a clinician marks it reviewed. */
export function BirthPlanCard({
  pregnancyId,
  zone,
  canReview,
}: {
  pregnancyId: string;
  zone: string | null;
  canReview: boolean;
}) {
  const q = useBirthPlan(pregnancyId);
  const [reviewing, setReviewing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (q.isPending)
    return <Loader kind="report" label="Loading her birth plan" />;
  if (q.isError) {
    return isFeatureOff(q.error) ? (
      <EmptyState title={OFF.birth_plan.title} text={OFF.birth_plan.text} />
    ) : (
      <p className="mc-alert mc-alert-error" role="alert">
        {q.error instanceof Error
          ? q.error.message
          : "Could not load her birth plan."}
      </p>
    );
  }
  const plan = q.data;
  if (plan === null) {
    return (
      <section className={s.card} aria-label="Birth plan">
        <div className={s.head}>
          <div>
            <h2>Birth plan</h2>
            <p>What she plans for the birth, as she writes it in her app.</p>
          </div>
        </div>
        <p className={s.quiet}>
          <b>No birth plan yet</b>
          She has not written a birth plan for this pregnancy. She does it in
          her app.
        </p>
      </section>
    );
  }
  const transport = [
    plan.transport_display,
    personText(plan.transport_contact_name, plan.transport_contact_phone),
  ]
    .filter(Boolean)
    .join(", ");
  const attendant = [plan.attendant_display, plan.attendant_name.trim()]
    .filter(Boolean)
    .join(", ");
  const donor = personText(plan.blood_donor_name, plan.blood_donor_phone);
  const companion = personText(plan.companion_name, plan.companion_phone);

  return (
    <div className={s.stack}>
      {notice && (
        <p className="mc-alert mc-alert-success" role="status">
          {notice}
        </p>
      )}
      <section className={s.card} aria-label="Birth plan">
        <div className={s.head}>
          <div>
            <h2>Birth plan</h2>
            <p>
              {plan.edited_at
                ? `She last changed it ${formatZoned(plan.edited_at, zone)}.`
                : "She has not changed it since she first saved it."}
            </p>
          </div>
          {canReview && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setReviewing(true)}
            >
              {plan.reviewed ? "Review again" : "Mark as reviewed"}
            </button>
          )}
        </div>
        <div className={s.review}>
          <span className={s.pill} data-tone={plan.reviewed ? "ok" : undefined}>
            {reviewText(plan, zone)}
          </span>
          {plan.changed_since_review && (
            <span className={s.pill} data-tone="note">
              {CHANGED_AFTER_REVIEW}
            </span>
          )}
        </div>
        {plan.review_note && (
          <p className={s.reviewNote}>Review note: {plan.review_note}</p>
        )}

        <div className={s.topics}>
          <section className={s.topic} aria-label="Getting there">
            <div className={s.topicHead}>
              <span className="mc-dot" aria-hidden>
                <MapPin size={18} strokeWidth={1.9} />
              </span>
              <h3>Getting there</h3>
            </div>
            <dl>
              <div>
                <dt>Where she plans to give birth</dt>
                <dd>{placeText(plan)}</dd>
              </div>
              <div>
                <dt>Who will attend</dt>
                <dd>{attendant}</dd>
              </div>
              <div>
                <dt>How she will get there</dt>
                <dd>{transport}</dd>
              </div>
              <div>
                <dt>An ambulance</dt>
                <dd>{ambulanceText(plan.ambulance_cover)}</dd>
              </div>
            </dl>
          </section>

          <section className={s.topic} aria-label="People with her">
            <div className={s.topicHead}>
              <span className="mc-dot" aria-hidden>
                <Users size={18} strokeWidth={1.9} />
              </span>
              <h3>People with her</h3>
            </div>
            <dl>
              <div>
                <dt>Someone to stay with her</dt>
                <dd>{companion ?? "Not given"}</dd>
              </div>
              <div>
                <dt>Possible blood donor</dt>
                <dd>
                  {donor ?? "Not given"}
                  {donor && <small>{plan.blood_donor_note}</small>}
                </dd>
              </div>
              <div>
                <dt>Her emergency contacts</dt>
                <dd>
                  {plan.emergency_contacts.length === 0 ? (
                    "She has not chosen any for the plan."
                  ) : (
                    <ul className={s.people}>
                      {plan.emergency_contacts.map((c) => (
                        <li key={`${c.name}-${c.phone}`}>
                          {[c.name, c.relation, c.phone]
                            .filter(Boolean)
                            .join(", ")}
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section className={s.topic} aria-label="Ready for the birth">
            <div className={s.topicHead}>
              <span className="mc-dot" aria-hidden>
                <PackageCheck size={18} strokeWidth={1.9} />
              </span>
              <h3>Ready for the birth</h3>
            </div>
            <dl>
              <div>
                <dt>Money set aside</dt>
                <dd>{moneyText(plan.money_set_aside)}</dd>
              </div>
              <div>
                <dt>Ready</dt>
                <dd>
                  {plan.items_ready.length ? (
                    <ul className={s.chips} data-tone="ok" aria-label="Ready">
                      {plan.items_ready.map((i) => (
                        <li key={i.code}>{i.label}</li>
                      ))}
                    </ul>
                  ) : (
                    "Nothing marked ready yet."
                  )}
                </dd>
              </div>
              <div>
                <dt>Still to get</dt>
                <dd>
                  {plan.items_missing.length ? (
                    <ul className={s.chips} aria-label="Still to get">
                      {plan.items_missing.map((i) => (
                        <li key={i.code}>{i.label}</li>
                      ))}
                    </ul>
                  ) : (
                    "Everything on the list is ready."
                  )}
                </dd>
              </div>
              <div>
                <dt>The danger signs</dt>
                <dd>
                  {plan.danger_signs_read && plan.danger_signs_read_at
                    ? `She read them ${formatZoned(plan.danger_signs_read_at, zone)}.`
                    : "She has not said she has read them."}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {plan.other_arrangements && (
          <div className={s.other}>
            <h3>Anything else she wrote</h3>
            <p>{plan.other_arrangements}</p>
          </div>
        )}
        {plan.sources.length > 0 && (
          <p className={s.hint}>Based on: {plan.sources.join("; ")}.</p>
        )}
      </section>
      {reviewing && (
        <ReviewModal
          pregnancyId={pregnancyId}
          onClose={() => setReviewing(false)}
          onDone={() => {
            setReviewing(false);
            setNotice("The plan is marked as reviewed.");
          }}
        />
      )}
    </div>
  );
}
