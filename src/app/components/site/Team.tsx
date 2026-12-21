"use client";

import Image from "next/image";
import { ShieldAlert } from "lucide-react";
import { Heading, Reveal, Stagger, StaggerItem } from "./motion";
import ui from "./site.module.css";
import s from "./Team.module.css";

// Real photos only: never a stock photo captioned with a teammate's name.
const TEAM = [
  {
    name: "Zaka Ullah Waheed",
    role: "Full-stack developer",
    photo: "/team/Zaka.png",
    size: [433, 577],
    tone: s.blue,
    // The photo's height as a share of the card's. Each photo has a
    // different empty band above the head (Zaka 28%, Ahmed 7%, Saleha 10% of
    // the file), so each is sized to put the top of every head at the same
    // line: 18% down the card.
    fill: "114%",
  },
  {
    name: "Ahmed Nawaz",
    role: "AI and machine learning",
    photo: "/team/Ahmed.png",
    size: [478, 522],
    tone: s.lime,
    fill: "88.4%",
  },
  {
    name: "Saleha Aftab Satti",
    role: "Mobile app developer",
    photo: "/team/Saleha.png",
    size: [450, 432],
    tone: s.grey,
    fill: "91.5%",
  },
] as const;

/** The team (`#built`, the menu's "Team") and what is not finished yet. */
export function Team() {
  return (
    <section
      id="built"
      className={`${ui.section} ${ui.grey}`}
      aria-labelledby="team-title"
    >
      <div className={s.head}>
        <div>
          <Reveal>
            <p className={ui.eyebrow}>The team</p>
          </Reveal>
          <Heading
            id="team-title"
            text="Three people, [[building it in the open.]]"
          />
        </div>
        <Reveal delay={0.1}>
          <p className={ui.lead}>
            The people who wrote the code, the model and the app, and who answer
            the email.
          </p>
        </Reveal>
      </div>

      <Stagger className={s.people}>
        {TEAM.map((p) => (
          <StaggerItem key={p.name} className={`${s.person} ${p.tone}`}>
            <span className={s.halo} aria-hidden />
            <Image
              src={p.photo}
              alt={p.name}
              width={p.size[0]}
              height={p.size[1]}
              sizes="(max-width: 899px) 80vw, 30vw"
              className={s.photo}
              style={{ height: p.fill }}
            />
            <span className={s.tag}>
              <b>{p.name}</b>
              {p.role}
            </span>
          </StaggerItem>
        ))}
      </Stagger>

      <Reveal className={s.honest}>
        <span className={s.honestIcon}>
          <ShieldAlert size={24} aria-hidden />
        </span>
        <div>
          <p className={s.honestTitle}>
            Not yet signed off by an obstetrician. We say so.
          </p>
          <p className={s.honestBody}>
            The risk model and the safety-net limits are cited but not yet
            reviewed by an obstetrician, and the band is not clinically
            validated. Each hospital&rsquo;s data is kept apart twice: in the
            application&rsquo;s code, and again in the database itself with
            row-level security, live in production. MomCare is not HIPAA or ISO
            27001 certified.
          </p>
        </div>
      </Reveal>
    </section>
  );
}
