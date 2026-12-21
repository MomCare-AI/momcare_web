"use client";

import { motion, type Variants } from "motion/react";
import {
  Ambulance,
  ArrowRightLeft,
  BarChart3,
  Activity,
  BellRing,
  Boxes,
  ClipboardList,
  FileText,
  HeartPulse,
  Inbox,
  LayoutGrid,
  MapPin,
  Search,
  ShieldCheck,
  Siren,
  Tent,
  Thermometer,
  Truck,
  UserRound,
  Users,
  Watch,
} from "lucide-react";
import { LogoIcon } from "@/core/brand/Logo";
import { arrive, EASE, VIEW } from "./motion";
import m from "./Screens.module.css";

/*
 * Drawn screens of the portals and the app, for the website only. Every
 * name and number on them is made up, each screen says "Example", and a
 * screen reader hears one description instead of the made-up rows.
 */

const list: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.25 } },
};
const row: Variants = {
  hidden: { opacity: 0, transform: "translateY(14px)" },
  show: {
    opacity: 1,
    ...arrive("translateY(0px)"),
    transition: { duration: 0.6, ease: EASE },
  },
};

type Level = "Low" | "Medium" | "High";
const PILL: Record<Level, string> = {
  Low: m.low,
  Medium: m.medium,
  High: m.high,
};

function Chrome({ title }: { title: string }) {
  return (
    <div className={m.bar}>
      <span className={m.dots}>
        <i />
        <i />
        <i />
      </span>
      <span className={m.title}>{title}</span>
      <span className={m.example}>Example screen</span>
    </div>
  );
}

const HUBS = [
  { icon: Users, label: "Patients", on: true },
  { icon: Search, label: "Quick lookup" },
  { icon: ClipboardList, label: "Care work", count: 3 },
  { icon: ArrowRightLeft, label: "Transfers" },
  { icon: Watch, label: "Devices" },
  { icon: Inbox, label: "Inbox & help" },
  { icon: BarChart3, label: "Reports" },
  { icon: ShieldCheck, label: "Administration" },
];

const PATIENTS: {
  name: string;
  weeks: number;
  bp: string;
  level: Level;
  note?: string;
}[] = [
  {
    name: "Amina Yusuf",
    weeks: 34,
    bp: "164/112",
    level: "High",
    note: "Care team alerted",
  },
  { name: "Lucía Romero", weeks: 29, bp: "142/91", level: "Medium" },
  { name: "Grace Okafor", weeks: 21, bp: "118/76", level: "Low" },
  { name: "Sara Malik", weeks: 37, bp: "121/79", level: "Low" },
  { name: "Mei Chen", weeks: 26, bp: "126/82", level: "Low" },
];

export function HospitalScreen() {
  return (
    <div
      className={m.screen}
      role="img"
      aria-label="Example of the hospital portal: a list of patients, each with her latest blood pressure and a Low, Medium or High risk label, and a high-risk alert climbing to the care team."
    >
      <div className={m.ui}>
        <Chrome title="Hospital portal" />
        <div className={m.body}>
          <aside className={m.side}>
            <LogoIcon labelled={false} className={m.mark} />
            {HUBS.map(({ icon: Icon, label, on, count }) => (
              <span key={label} className={m.hub} data-on={on ? "" : undefined}>
                <Icon aria-hidden />
                {label}
                {count ? <b>{count}</b> : null}
              </span>
            ))}
          </aside>
          <div className={m.main}>
            <div className={m.top}>
              <div>
                <p className={m.kicker}>Patients</p>
                <p className={m.h}>Overview</p>
              </div>
              <span className={m.search}>
                <Search aria-hidden />
                Find a patient
              </span>
            </div>
            <div className={m.stats}>
              <span>
                <small>Under monitoring</small>
                <b>48</b>
              </span>
              <span>
                <small>High risk now</small>
                <b>
                  2 <i className={m.high}>High</i>
                </b>
              </span>
              <span>
                <small>Alerts waiting</small>
                <b>3</b>
              </span>
            </div>
            <motion.div
              className={m.table}
              variants={list}
              initial="hidden"
              whileInView="show"
              viewport={VIEW}
            >
              <div className={m.th}>
                <span>Patient</span>
                <span>Week</span>
                <span>Latest BP</span>
                <span>Risk</span>
              </div>
              {PATIENTS.map((p) => (
                <motion.div
                  key={p.name}
                  className={m.tr}
                  data-rise=""
                  variants={row}
                >
                  <span className={m.who}>
                    <i>
                      {p.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")}
                    </i>
                    <span>
                      {p.name}
                      {p.note ? <small>{p.note}</small> : null}
                    </span>
                  </span>
                  <span>{p.weeks}</span>
                  <span className={m.num}>{p.bp}</span>
                  <span>
                    <i className={PILL[p.level]}>{p.level}</i>
                  </span>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
        <motion.div
          className={m.toast}
          data-rise=""
          initial={{ opacity: 0, transform: "translateY(30px) scale(0.94)" }}
          whileInView={{ opacity: 1, ...arrive("translateY(0px) scale(1)") }}
          viewport={VIEW}
          transition={{ duration: 0.8, ease: EASE, delay: 0.9 }}
        >
          <span className={m.toastIcon}>
            <BellRing aria-hidden />
          </span>
          <span>
            <b>High · 164/112 mmHg</b>
            <small>Unanswered. Climbs to the care team in 4:52</small>
          </span>
        </motion.div>
      </div>
    </div>
  );
}

const NGO_MENU = [
  { icon: LayoutGrid, label: "Dashboard" },
  { icon: Watch, label: "Bands" },
  { icon: FileText, label: "Applications" },
  { icon: UserRound, label: "Beneficiaries" },
  { icon: Siren, label: "Emergencies", on: true, count: 1 },
  { icon: Truck, label: "Fleet" },
  { icon: Tent, label: "Camps" },
  { icon: Boxes, label: "Supplies" },
];
const STEPS = [
  "Requested",
  "Accepted",
  "Dispatched",
  "En route",
  "Arrived",
  "Handed over",
  "Closed",
];
const NOW = 3;

export function NgoScreen() {
  return (
    <div
      className={m.screen}
      role="img"
      aria-label="Example of the NGO portal: an emergency transport case on its way, with the steps from requested to closed, and the band programme's stock."
    >
      <div className={m.ui}>
        <Chrome title="NGO portal" />
        <div className={m.body}>
          <aside className={m.side}>
            <LogoIcon labelled={false} className={m.mark} />
            {NGO_MENU.map(({ icon: Icon, label, on, count }) => (
              <span key={label} className={m.hub} data-on={on ? "" : undefined}>
                <Icon aria-hidden />
                {label}
                {count ? <b>{count}</b> : null}
              </span>
            ))}
          </aside>
          <div className={m.main}>
            <div className={m.top}>
              <div>
                <p className={m.kicker}>Emergencies</p>
                <p className={m.h}>Transport case</p>
              </div>
              <span className={m.live}>
                <i />
                Live
              </span>
            </div>
            <div className={m.case}>
              <div className={m.caseTop}>
                <span className={m.caseIcon}>
                  <Ambulance aria-hidden />
                </span>
                <span>
                  <b>Ambulance 04 · en route</b>
                  <small>
                    Requested by a partner hospital · 2 crew on board
                  </small>
                </span>
                <span className={m.eta}>
                  <small>ETA</small>
                  12 min
                </span>
              </div>
              <motion.ol
                className={m.steps}
                variants={list}
                initial="hidden"
                whileInView="show"
                viewport={VIEW}
              >
                {STEPS.map((step, i) => (
                  <motion.li
                    key={step}
                    data-rise=""
                    variants={row}
                    data-state={i < NOW ? "done" : i === NOW ? "now" : "later"}
                  >
                    <i />
                    {step}
                  </motion.li>
                ))}
              </motion.ol>
              <p className={m.private}>
                <MapPin aria-hidden />
                Her location is shared only while this case is open.
              </p>
            </div>
            <div className={m.stats}>
              <span>
                <small>Bands in stock</small>
                <b>24</b>
              </span>
              <span>
                <small>On loan</small>
                <b>61</b>
              </span>
              <span>
                <small>Due back this week</small>
                <b>5</b>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const SIGNS = [
  "Severe headache",
  "Blurred vision",
  "Bleeding",
  "Swollen face or hands",
  "Baby moving less",
];

export function AppScreens() {
  return (
    <div
      className={m.phones}
      role="img"
      aria-label="Example of the mother's app on two phones: her heart rate, temperature and blood pressure with a Low risk label, and a list of danger signs she can report, with an SOS button."
    >
      <motion.div
        className={`${m.phone} ${m.phoneBack}`}
        data-rise=""
        initial={{ opacity: 0, transform: "translateY(60px) rotate(-2deg)" }}
        whileInView={{ opacity: 1, transform: "translateY(0px) rotate(-6deg)" }}
        viewport={VIEW}
        transition={{ duration: 1, ease: EASE, delay: 0.15 }}
      >
        <div className={m.phoneIn}>
          <span className={m.notch} />
          <p className={m.pKicker}>Report a danger sign</p>
          <p className={m.pH}>How are you feeling?</p>
          <span className={m.lang}>
            <b>English</b>
            <span>اردو</span>
          </span>
          <ul className={m.signs}>
            {SIGNS.map((sign, i) => (
              <li key={sign} data-on={i === 1 ? "" : undefined}>
                <i />
                {sign}
              </li>
            ))}
          </ul>
          <span className={m.sos}>SOS · alert my care team</span>
        </div>
      </motion.div>
      <motion.div
        className={`${m.phone} ${m.phoneFront}`}
        data-rise=""
        initial={{ opacity: 0, transform: "translateY(80px) rotate(2deg)" }}
        whileInView={{ opacity: 1, transform: "translateY(0px) rotate(4deg)" }}
        viewport={VIEW}
        transition={{ duration: 1, ease: EASE, delay: 0.3 }}
      >
        <div className={m.phoneIn}>
          <span className={m.notch} />
          <p className={m.pKicker}>Week 28 · Good morning</p>
          <p className={m.pH}>Your readings</p>
          <span className={m.band}>
            <Watch aria-hidden />
            Band connected · 87%
          </span>
          <span className={m.vital}>
            <HeartPulse aria-hidden />
            <small>Heart rate</small>
            <b>
              76 <em>bpm</em>
            </b>
            <svg viewBox="0 0 100 24" className={m.spark} aria-hidden>
              <path d="M0 14 H18 L22 6 L27 20 L31 12 H50 L54 4 L59 21 L63 12 H82 L86 7 L90 18 L94 12 H100" />
            </svg>
          </span>
          <span className={m.vital}>
            <Thermometer aria-hidden />
            <small>Temperature</small>
            <b>
              36.8 <em>°C</em>
            </b>
          </span>
          <span className={`${m.vital} ${m.vitalBp}`}>
            <Activity aria-hidden />
            <small>Blood pressure</small>
            <b>
              118/76 <em>mmHg</em>
            </b>
            <i className={m.low}>Low risk</i>
          </span>
          <span className={m.pExample}>Example screen · app coming soon</span>
        </div>
      </motion.div>
    </div>
  );
}
