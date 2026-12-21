"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { ArrowUpRight, Maximize2, Pause, Play } from "lucide-react";
import { Heading, Reveal, Stagger, StaggerItem } from "./motion";
import ui from "./site.module.css";
import s from "./BandFilm.module.css";

/** Where each of the film's own chapter titles starts, in seconds. */
const CHAPTERS = [
  { at: 0, title: "Form" },
  { at: 11, title: "Architecture" },
  { at: 29, title: "Biometric sensing" },
  { at: 59, title: "Signal path" },
  { at: 75, title: "Measurements" },
  { at: 85, title: "Connectivity" },
  { at: 101, title: "Pulsara H1" },
] as const;
const LENGTH = 112;

/** What MomCare does with the band's numbers (the band page has the detail). */
const FACTS = [
  {
    big: "300 → 1",
    body: "Five minutes of per-second values become one reading: the median of the usable seconds, scored at once.",
  },
  {
    big: "150 s",
    body: "At least half of every window must be usable, so a loose strap cannot produce a reassuring number.",
  },
  {
    big: "20%",
    body: "Battery under 20%, or four hours with no data, opens a notice for her. For silence, her care team is told too.",
  },
  {
    big: "1 band",
    body: "Only a band her hospital registered, or one lent through an NGO programme, can pair. One per pregnancy.",
  },
] as const;

function chapterAt(t: number) {
  let i = 0;
  CHAPTERS.forEach((c, n) => {
    if (t >= c.at) i = n;
  });
  return i;
}

/**
 * The band's concept film, full width on a dark stage. It plays muted while
 * it is on screen; the chapters under it jump through the film and show how
 * far the current one has run.
 */
export function BandFilm() {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const railRef = useRef<HTMLOListElement>(null);
  const still = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  // Once the visitor pauses, scrolling past must not start it again.
  const heldRef = useRef(false);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start end", "start 0.2"],
  });
  const scale = useTransform(scrollYProgress, [0, 1], [still ? 1 : 0.86, 1]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || still) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !heldRef.current)
          void video.play()?.catch(() => {});
        else if (!entry.isIntersecting) video.pause();
      },
      { threshold: 0.35 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [still]);

  const onTime = () => {
    const video = videoRef.current;
    const rail = railRef.current;
    if (!video || !rail) return;
    const t = video.currentTime;
    const i = chapterAt(t);
    const end = CHAPTERS[i + 1]?.at ?? LENGTH;
    const part = Math.min(1, (t - CHAPTERS[i].at) / (end - CHAPTERS[i].at));
    // Written straight to the page: no re-render four times a second.
    rail.style.setProperty("--run", part.toFixed(3));
    if (i !== current) setCurrent(i);
  };

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      heldRef.current = false;
      void video.play()?.catch(() => {});
    } else {
      heldRef.current = true;
      video.pause();
    }
  };

  const jump = (i: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = CHAPTERS[i].at + 0.05;
    heldRef.current = false;
    setCurrent(i);
    void video.play()?.catch(() => {});
  };

  const full = () => {
    const video = videoRef.current as
      (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!video) return;
    if (video.requestFullscreen) void video.requestFullscreen();
    else video.webkitEnterFullscreen?.();
  };

  return (
    <section
      id="band"
      className={`${ui.section} ${ui.dark} ${s.band}`}
      aria-labelledby="band-title"
    >
      <div className={s.head}>
        <div>
          <Reveal>
            <p className={ui.eyebrow}>The band</p>
          </Reveal>
          <Heading
            id="band-title"
            text="Worn on her wrist, [[read every second.]]"
          />
        </div>
        <Reveal delay={0.1}>
          <p className={ui.lead}>
            The band reads her heart rate, temperature and blood pressure every
            second. Her phone passes the values to MomCare in five-minute
            windows, and each window becomes one scored reading.
          </p>
        </Reveal>
      </div>

      <div className={s.player}>
        <div ref={stageRef} className={s.stageWrap}>
          <motion.div className={s.stage} style={{ scale }}>
            <video
              ref={videoRef}
              className={s.video}
              src="/videos/pulsara-h1-film.mp4"
              poster="/images/pulsara-h1-poster.webp"
              muted
              loop
              playsInline
              preload="none"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onTimeUpdate={onTime}
              aria-label="Concept film of the band: its shape, the parts inside, how it senses, the path of a signal, the measurements and how they reach a phone"
            />
            <div className={s.controls}>
              <button
                type="button"
                className={s.control}
                onClick={toggle}
                aria-label={playing ? "Pause the film" : "Play the film"}
              >
                {playing ? (
                  <Pause size={18} aria-hidden />
                ) : (
                  <Play size={18} aria-hidden />
                )}
              </button>
              <span className={s.now} aria-live="polite">
                <span className={s.nowNum}>0{current + 1}</span>
                {CHAPTERS[current].title}
              </span>
              <button
                type="button"
                className={s.control}
                onClick={full}
                aria-label="Watch the film full screen"
              >
                <Maximize2 size={17} aria-hidden />
              </button>
            </div>
          </motion.div>
        </div>

        <ol ref={railRef} className={s.rail} aria-label="Chapters of the film">
          {CHAPTERS.map((c, i) => (
            <li key={c.title}>
              <button
                type="button"
                className={s.chapter}
                data-state={
                  i === current ? "now" : i < current ? "done" : "later"
                }
                aria-current={i === current ? "step" : undefined}
                onClick={() => jump(i)}
              >
                <span className={s.bar} aria-hidden>
                  <span />
                </span>
                <span className={s.chapterNum}>0{i + 1}</span>
                <span className={s.chapterTitle}>{c.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <Reveal>
        <p className={s.note}>
          A concept film of the band. The readings on its screens are simulated,
          and the glucose and haemoglobin sensing it shows are research ideas:
          MomCare does not measure them from the band. No band is clinically
          validated yet.
        </p>
      </Reveal>

      <Stagger className={s.facts}>
        {FACTS.map((f) => (
          <StaggerItem key={f.big} className={s.fact}>
            <strong>{f.big}</strong>
            <p>{f.body}</p>
          </StaggerItem>
        ))}
      </Stagger>

      <Reveal>
        <Link href="/wearable-pregnancy-vitals-band" className={ui.link}>
          How band readings work
          <ArrowUpRight size={18} aria-hidden />
        </Link>
      </Reveal>
    </section>
  );
}
