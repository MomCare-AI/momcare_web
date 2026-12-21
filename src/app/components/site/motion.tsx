"use client";

import { motion, type Variants } from "motion/react";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import ui from "./site.module.css";

/** Every entrance on the page eases the same way, so sections feel like one piece. */
export const EASE = [0.16, 1, 0.3, 1] as const;

/** Starts a little before the element is fully on screen; plays once. */
export const VIEW = { once: true, margin: "0px 0px -12% 0px" } as const;

/**
 * Where an entrance ends. Entrances move by `transform` itself, which the
 * browser plays on the graphics chip. With `x`, `y` or `scale`, Motion sets
 * the style by script on every frame, and on a phone that is busy scrolling
 * the words stutter. Once it has arrived, the element is left untransformed.
 *
 * Motion's reduced-motion setting does not cover `transform`, so each element
 * also carries `data-rise`, which landing.css holds still.
 */
export const arrive = (transform: string) => ({
  transform,
  transitionEnd: { transform: "none" },
});

const TAGS = {
  div: motion.div,
  li: motion.li,
  p: motion.p,
  article: motion.article,
  figure: motion.figure,
} as const;

/** Rises and fades in as it scrolls into view. */
export function Reveal({
  children,
  as = "div",
  className,
  style,
  delay = 0,
  y = 34,
}: {
  children: ReactNode;
  as?: keyof typeof TAGS;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  y?: number;
}) {
  const Tag = TAGS[as];
  return (
    <Tag
      className={className}
      style={style}
      data-rise=""
      initial={{ opacity: 0, transform: `translateY(${y}px)` }}
      whileInView={{ opacity: 1, ...arrive("translateY(0px)") }}
      viewport={VIEW}
      transition={{ duration: 0.95, ease: EASE, delay }}
    >
      {children}
    </Tag>
  );
}

const list: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const item: Variants = {
  hidden: { opacity: 0, transform: "translateY(26px)" },
  show: {
    opacity: 1,
    ...arrive("translateY(0px)"),
    transition: { duration: 0.8, ease: EASE },
  },
};

/** A list whose items arrive one after another. */
export function Stagger({
  children,
  className,
  as = "ul",
}: {
  children: ReactNode;
  className?: string;
  as?: "ul" | "ol" | "div";
}) {
  const Tag = as === "ul" ? motion.ul : as === "ol" ? motion.ol : motion.div;
  return (
    <Tag
      className={className}
      variants={list}
      initial="hidden"
      whileInView="show"
      viewport={VIEW}
    >
      {children}
    </Tag>
  );
}

export function StaggerItem({
  children,
  className,
  as = "li",
  style,
}: {
  children: ReactNode;
  className?: string;
  as?: "li" | "div";
  style?: CSSProperties;
}) {
  const Tag = as === "li" ? motion.li : motion.div;
  return (
    <Tag className={className} data-rise="" variants={item} style={style}>
      {children}
    </Tag>
  );
}

const words: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};
const word: Variants = {
  hidden: { transform: "translateY(112%) rotate(6deg)" },
  show: {
    ...arrive("translateY(0%) rotate(0deg)"),
    transition: { duration: 1, ease: EASE },
  },
};
/** Headings wait until they are well inside the window, so the rise is seen. */
const HEADING_VIEW = { once: true, margin: "0px 0px -20% 0px" } as const;

/**
 * A heading whose words rise into place. Text inside [[double brackets]] is
 * coloured blue. The words stay real text, so it reads and copies normally.
 */
export function Heading({
  text,
  as = "h2",
  id,
  className,
}: {
  text: string;
  as?: "h2" | "h3";
  id?: string;
  className?: string;
}) {
  const Tag = as === "h2" ? motion.h2 : motion.h3;
  const parts = text.split(/(\[\[.*?\]\])/).filter(Boolean);
  let n = 0;
  return (
    <Tag
      id={id}
      className={className ?? ui.h2}
      variants={words}
      initial="hidden"
      whileInView="show"
      viewport={HEADING_VIEW}
    >
      {parts.map((part) => {
        const accent = part.startsWith("[[");
        const clean = accent ? part.slice(2, -2) : part;
        return clean
          .split(" ")
          .filter(Boolean)
          .map((w) => (
            // The space sits outside the clipped box, or the line would
            // read as one long word.
            <Fragment key={n++}>
              <span className={ui.word}>
                <motion.span
                  className={`${ui.wordIn}${accent ? ` ${ui.accent}` : ""}`}
                  data-rise=""
                  variants={word}
                >
                  {w}
                </motion.span>
              </span>{" "}
            </Fragment>
          ));
      })}
    </Tag>
  );
}
