"use client";

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useReducedMotion } from "motion/react";
import { Check, type LucideIcon } from "lucide-react";

import { BRAND } from "@/core/brand/Logo";
import {
  ease,
  heel,
  pathOf,
  pointAt,
  reachBack,
  whenAt,
  type Lifeline,
  type Point,
} from "./lifeline";
import s from "./lifelineScene.module.css";

export interface SceneStation {
  label: string;
  Icon: LucideIcon;
  tone: "white" | "lime" | "ink";
}

interface Props {
  line: Lifeline;
  stations: SceneStation[];
  /** Sign-up: the step being filled in. Left out, the "o" keeps running. */
  step?: number;
}

/** The entrance: they rise, the line draws, the stations pop. The "o" waits
 *  for it. The steps are timed in lifelineScene.module.css. */
export const INTRO = 1700;
/** One run of the "o", in milliseconds. */
export const LOOP = 6400;
const START = 450;
const TRAVEL = 3900;
export const ARRIVE = START + TRAVEL;
const STEP_TRAVEL = 1100;

const play = (
  el: Element | null | undefined,
  frames: Keyframe[],
  timing: KeyframeAnimationOptions
) => el?.animate?.(frames, timing);

/** `transform` for a box as big as the drawing, so % means "of the drawing". */
const moveTo = (line: Lifeline, [x, y]: Point) =>
  `translate(${((x / line.w) * 100).toFixed(2)}%, ${((y / line.h) * 100).toFixed(2)}%)`;

/** A double beat, like a heart, starting at `at`. */
const beatFrames = (at: number, size: number, total: number): Keyframe[] => [
  { transform: "scale(1)", offset: 0 },
  ...(
    [
      [0, 1],
      [180, size],
      [390, 1 + (size - 1) * 0.25],
      [560, 1 + (size - 1) * 0.7],
      [950, 1],
    ] as const
  ).map(([t, k]) => ({
    transform: `scale(${k})`,
    offset: Math.min(1, (at + t) / total),
  })),
  { transform: "scale(1)", offset: 1 },
];

/** Only a picture: AuthStage lists the sign-up steps for screen readers.
 *  The boxes that move are HTML and move by `transform`, so the graphics chip
 *  plays them; only the line itself is redrawn. */
export function LifelineScene({ line, stations, step }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const still = !!useReducedMotion();
  const signUp = step !== undefined;
  const [start, setStart] = useState(line.path[0][0]);
  const run = useMemo(() => reachBack(line, start), [line, start]);
  const track = useMemo(() => pathOf(line.points), [line]);
  const d = useMemo(() => pathOf(run.points), [run]);
  const reached = signUp ? (run.stops[step] ?? 1) : 0;
  /** The step it is on, and the one it came from (-1: from the child). */
  const trip = useRef({ from: -1, to: -1 });

  // A wide window stands the pair further left (see `.pair`); the line then
  // starts at the child's heel all the same.
  useLayoutEffect(() => {
    const el = root.current;
    const pair = el?.querySelector<HTMLElement>('[data-part="pair"]');
    if (!el || !pair || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      if (!el.clientWidth) return;
      const x = (pair.offsetLeft * line.w) / el.clientWidth;
      setStart(Math.round(heel(line, x)));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [line]);

  // Sign-in: the child kicks the "o", it passes everyone, the line fades, again.
  useEffect(() => {
    const el = root.current;
    if (!el || signUp || still) return;
    const q = (name: string) => el.querySelector(`[data-part="${name}"]`);
    const loop = { duration: LOOP, iterations: Infinity, delay: INTRO };
    const at = (ms: number) => ms / LOOP;
    const FRAMES = 80;
    const frames = Array.from({ length: FRAMES + 1 }, (_, i) => i / FRAMES);

    const all = [
      play(
        q("o"),
        [
          { transform: moveTo(run, pointAt(run, 0)), opacity: 1, offset: 0 },
          ...frames.map((t) => ({
            transform: moveTo(run, pointAt(run, ease(t))),
            opacity: 1,
            offset: at(START + TRAVEL * t),
          })),
          {
            transform: moveTo(run, pointAt(run, 1)),
            opacity: 0,
            offset: at(ARRIVE + 200),
          },
          {
            transform: moveTo(run, pointAt(run, 0)),
            opacity: 0,
            offset: at(ARRIVE + 201),
          },
          {
            transform: moveTo(run, pointAt(run, 0)),
            opacity: 0,
            offset: at(5500),
          },
          {
            transform: moveTo(run, pointAt(run, 0)),
            opacity: 1,
            offset: at(5900),
          },
          { transform: moveTo(run, pointAt(run, 0)), opacity: 1, offset: 1 },
        ],
        loop
      ),
      play(
        q("done"),
        [
          { strokeDashoffset: 1, opacity: 1, offset: 0 },
          ...frames.map((t) => ({
            strokeDashoffset: 1 - ease(t),
            opacity: 1,
            offset: at(START + TRAVEL * t),
          })),
          { strokeDashoffset: 0, opacity: 0, offset: at(ARRIVE + 650) },
          { strokeDashoffset: 1, opacity: 0, offset: at(ARRIVE + 651) },
          { strokeDashoffset: 1, opacity: 0, offset: 1 },
        ],
        loop
      ),
      play(
        q("child"),
        [
          { transform: "rotate(0deg)", offset: 0 },
          { transform: "rotate(-12deg)", offset: at(290) },
          { transform: "rotate(10deg)", offset: at(460) },
          { transform: "rotate(0deg)", offset: at(850) },
          { transform: "rotate(0deg)", offset: 1 },
        ],
        loop
      ),
      play(q("mother"), beatFrames(START, 1.025, LOOP), loop),
      ...run.stops.flatMap((p, i) => {
        const t = START + TRAVEL * whenAt(p);
        return [
          play(q(`disc${i}`), beatFrames(t, 1.2, LOOP), loop),
          play(
            q(`ring${i}`),
            [
              { transform: "scale(1)", opacity: 0, offset: 0 },
              { transform: "scale(1)", opacity: 0, offset: at(t) },
              { transform: "scale(1.05)", opacity: 0.8, offset: at(t + 60) },
              { transform: "scale(1.75)", opacity: 0, offset: at(t + 1000) },
              { transform: "scale(1.75)", opacity: 0, offset: 1 },
            ],
            loop
          ),
        ];
      }),
    ];
    return () => all.forEach((a) => a?.cancel());
  }, [run, stations, signUp, still]);

  // Sign-up: every step sends the "o" on to the next station, where it stays.
  useEffect(() => {
    const el = root.current;
    if (!el || !signUp) return;
    if (trip.current.to !== step)
      trip.current = { from: trip.current.to, to: step };
    if (still) return;
    const from = run.stops[trip.current.from] ?? 0;
    const q = (name: string) => el.querySelector(`[data-part="${name}"]`);
    const frames = Array.from({ length: 31 }, (_, i) => i / 30);
    const forward = reached > from;
    const wait = trip.current.from < 0 ? INTRO : 0;
    const all = [
      play(
        q("o"),
        frames.map((t) => ({
          transform: moveTo(
            run,
            pointAt(run, from + (reached - from) * ease(t))
          ),
          opacity: t > 0.93 ? 0 : 1,
          offset: t,
        })),
        { duration: STEP_TRAVEL, delay: wait }
      ),
      forward &&
        play(
          q("child"),
          [
            { transform: "rotate(0deg)" },
            { transform: "rotate(-12deg)", offset: 0.35 },
            { transform: "rotate(10deg)", offset: 0.55 },
            { transform: "rotate(0deg)" },
          ],
          { duration: 850, delay: wait }
        ),
      play(q(`disc${step}`), beatFrames(0, 1.2, 950), {
        duration: 950,
        delay: wait + STEP_TRAVEL - 120,
      }),
    ];
    return () => all.forEach((a) => a && a.cancel());
  }, [run, signUp, step, reached, still]);

  const { pair } = line;
  const place = (x: number, y: number, size: number): CSSProperties => ({
    left: `calc(var(--u) * ${x})`,
    top: `calc(var(--u) * ${y})`,
    width: `calc(var(--u) * ${size})`,
    height: `calc(var(--u) * ${size})`,
  });

  return (
    <div
      ref={root}
      className={s.frame}
      style={{ aspectRatio: `${line.w} / ${line.h}` }}
      aria-hidden
    >
      <div
        className={s.scene}
        style={
          {
            "--u": `calc(100cqw / ${line.w})`,
            "--intro": `${INTRO}ms`,
          } as CSSProperties
        }
        data-still={still || undefined}
      >
        {/* The ground they stand on runs off the left of the page. */}
        <span
          className={s.ground}
          style={{
            top: `calc(var(--u) * ${pair.ground})`,
            right: `calc(100% - var(--u) * ${line.points[0][0]})`,
          }}
        />
        <svg className={s.line} viewBox={`0 0 ${line.w} ${line.h}`} aria-hidden>
          <path className={s.track} d={track} pathLength={1} />
          <path
            className={s.done}
            data-part="done"
            data-step={signUp || undefined}
            d={d}
            pathLength={1}
            style={{ strokeDashoffset: still && !signUp ? 0 : 1 - reached }}
          />
        </svg>

        {/* Under the stations: it goes in one side and out of the other. */}
        <span
          className={s.mover}
          data-part="o"
          style={{
            transform: moveTo(run, pointAt(run, 0)),
            opacity: signUp || still ? 0 : 1,
          }}
          aria-hidden
        >
          <span className={s.o} />
        </span>

        {stations.map(({ label, Icon, tone }, i) => {
          const at = line.stations[i];
          const done = signUp && i < step;
          const now = signUp && i === step;
          const Mark = done ? Check : Icon;
          return (
            <Fragment key={label}>
              <span
                className={s.station}
                style={
                  {
                    ...place(at.x, at.y, line.stationSize),
                    "--at": whenAt(line.stops[i]).toFixed(3),
                  } as CSSProperties
                }
                data-tone={
                  !signUp ? tone : done ? "finished" : now ? "lime" : "waiting"
                }
              >
                <span className={s.ring} data-part={`ring${i}`} />
                <span className={s.disc} data-part={`disc${i}`}>
                  <Mark strokeWidth={done ? 2.6 : 1.8} aria-hidden />
                </span>
              </span>
              {at.label && (
                <span
                  className={s.label}
                  data-side={at.label.side}
                  data-now={now || undefined}
                  data-name={label}
                  style={
                    {
                      left: `calc(var(--u) * ${at.label.x})`,
                      top: `calc(var(--u) * ${at.label.y})`,
                      "--at": whenAt(line.stops[i]).toFixed(3),
                    } as CSSProperties
                  }
                />
              )}
            </Fragment>
          );
        })}

        <Pair line={line} />
      </div>
    </div>
  );
}

const BOX = "0 -76 142 176";

function Eyes({ x, y, apart, r }: Record<"x" | "y" | "apart" | "r", number>) {
  return (
    <g className={s.look}>
      <g className={s.open}>
        <g className={s.blink}>
          <ellipse cx={x - apart} cy={y} rx={r} ry={r * 1.28} />
          <ellipse cx={x + apart} cy={y} rx={r} ry={r * 1.28} />
        </g>
      </g>
      {[x - apart, x + apart].map((cx) => (
        <path
          key={cx}
          className={s.shut}
          d={`M${cx - r * 0.9} ${y}q${r * 0.9} ${r * 0.95} ${r * 1.8} 0`}
          strokeWidth={r * 0.46}
        />
      ))}
    </g>
  );
}

/** The mother and child from the logo. AuthStage tells them where to look. */
function Pair({ line }: { line: Lifeline }) {
  const { x, ground, scale } = line.pair;
  return (
    <div
      className={s.pair}
      data-part="pair"
      style={
        {
          "--x": `calc(var(--u) * ${x})`,
          top: `calc(var(--u) * ${ground - 176 * scale})`,
          width: `calc(var(--u) * ${142 * scale})`,
          height: `calc(var(--u) * ${176 * scale})`,
        } as CSSProperties
      }
      aria-hidden
    >
      <div className={s.hop} data-hop="child">
        <div className={s.child} data-part="child">
          <svg viewBox={BOX}>
            <path
              fill={BRAND.green}
              d="M74.25 11.05A39.75 39.75 0 0 1 141.5 39.75V100H117V39.75A15.25 15.25 0 0 0 86.5 39.75H74.25Z"
            />
          </svg>
          <div className={s.childHead}>
            <svg viewBox={BOX}>
              <circle cx={101.75} cy={-20} r={15.5} fill={BRAND.green} />
              <Eyes x={101.75} y={-20} apart={5.6} r={2.9} />
            </svg>
          </div>
        </div>
      </div>
      <div className={s.hop} data-hop="mother">
        <div className={s.mother} data-part="mother">
          <svg viewBox={BOX}>
            <path
              fill="none"
              stroke={BRAND.white}
              strokeWidth={24.5}
              d="M12.25 100V9.25A31 31 0 0 1 74.25 9.25V100"
            />
          </svg>
          <div className={s.motherHead}>
            <svg viewBox={BOX}>
              <circle cx={43.25} cy={-56.5} r={18} fill={BRAND.white} />
              <Eyes x={43.25} y={-56.5} apart={6.6} r={3.4} />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
