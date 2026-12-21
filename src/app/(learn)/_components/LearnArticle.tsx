import Image from "next/image";
import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  Baby,
  BatteryLow,
  BellRing,
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  CalendarClock,
  ChartColumn,
  Check,
  CircleHelp,
  CircleSlash,
  Clock,
  Eye,
  Gauge,
  HeartHandshake,
  Info,
  Layers,
  Link2,
  ListChecks,
  ListOrdered,
  Lock,
  MapPin,
  Plus,
  Quote,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Timer,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { breadcrumbJsonLd, faqJsonLd } from "@/core/config/jsonLd";
import { FAQ_PAGES } from "../_content/faqs";
import { GLOSSARY } from "../_content/glossary";
import { TOPICS } from "../_content/topics";
import type { LearnPage, QA, Section } from "../_content/types";
import { LINK_PATTERN, plainText } from "./RichText";
import { LearnHero, type Crumb } from "./LearnHero";
import { DEFAULT_PILLS, photosFor, type TopicExtra } from "./topicExtras";
import styles from "../learn.module.css";

type PageLink = { path: string; anchor: string };

/** A heading as an anchor: "The three rungs" → "the-three-rungs". */
export const anchorOf = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Sections that state what MomCare does not do, set apart from the rest. */
const LIMITS = new Set(["Limits", "What MomCare does not do"]);

/** An icon for a section, from what its heading is about. */
const ICONS: [RegExp, LucideIcon][] = [
  [/rung/i, ListOrdered],
  [/clock/i, Clock],
  [/flicker/i, Activity],
  [/per source/i, Layers],
  [/seconds/i, Timer],
  [/pairing/i, Link2],
  [/battery/i, BatteryLow],
  [/cuff/i, Gauge],
  [/opinion/i, Scale],
  [/missing/i, CircleSlash],
  [/tighten/i, SlidersHorizontal],
  [/overdue/i, CalendarClock],
  [/checklist/i, ListChecks],
  [/reminder/i, BellRing],
  [/indicator/i, ChartColumn],
  [/self-harm/i, ShieldAlert],
  [/who sees/i, Eye],
  [/screening is offered/i, CalendarCheck],
  [/local practice/i, MapPin],
  [/ngos/i, HeartHandshake],
  [/data stays/i, Lock],
  [/enrolment/i, UserPlus],
  [/readings and risk/i, Activity],
  [/danger signs/i, BellRing],
  [/postnatal/i, Baby],
  [/her app/i, Smartphone],
];
const iconFor = (heading: string) =>
  ICONS.find(([re]) => re.test(heading))?.[1] ?? BookOpen;

/** The summary's first sentence: the hero says that much, the rest waits. */
export function firstSentence(text: string) {
  const m = /^(.+?[.!?])\s+(?=[A-Z])/.exec(text);
  return m ? m[1] : text;
}

const cssVar = (name: string, value: number) =>
  ({ [name]: value }) as CSSProperties;

/**
 * A figure in running text: a number with its unit ("5 minutes", "88.4%"),
 * a pressure ("140/90 mmHg") or a threshold ("13 or more"). A bare number
 * ("Rung 1", "PHQ-9", "2016") is left alone.
 */
const FIGURE =
  /(?<![\w./-])\d+(?:[.,]\d+)?(?:\/\d+)?(?:\s(?:or more|or above|and over))?(?:\s?(?:mmHg|minutes?|hours?|seconds?|weeks?|days?|%|per cent|g\/dL|kg|bpm))?(?![\w/-])/g;
const isFigure = (m: string) => /[/%]|[a-z]/i.test(m);

/** The first figure a section states, for the card beside it. */
function firstFigure(section: Section) {
  for (const text of [...section.paragraphs, ...(section.bullets ?? [])]) {
    for (const m of plainText(text).matchAll(FIGURE)) {
      if (isFigure(m[0])) return m[0];
    }
  }
  return undefined;
}

/** How many words a piece of copy has, links counted by their words. */
const wordCount = (text: string) =>
  plainText(text).split(/\s+/).filter(Boolean).length;

/**
 * Copy with its links, and a lime marker that sweeps under each figure. With
 * `flow` (the number of words before it), every word is wrapped so that it
 * can arrive in turn. A word that touches a figure or a link stays inline, so
 * a line never breaks between "5 minutes" and its comma.
 */
function Figures({ text, flow }: { text: string; flow?: number }) {
  const out: ReactNode[] = [];
  let k = 0;
  let n = flow ?? 0;
  const flows = flow !== undefined;
  const words = (s: string, first: boolean, last: boolean) => {
    if (!flows) {
      out.push(s);
      return;
    }
    const parts = s.split(/(\s+)/).filter(Boolean);
    parts.forEach((part, i) => {
      if (/^\s+$/.test(part)) {
        out.push(part);
        return;
      }
      const touches = (i === 0 && !first) || (i === parts.length - 1 && !last);
      out.push(
        <span
          key={k++}
          className={touches ? styles.tl : styles.tw}
          style={cssVar("--t", n++)}
        >
          {part}
        </span>
      );
    });
  };
  const plain = (s: string, first: boolean, end: boolean) => {
    let last = 0;
    for (const m of s.matchAll(FIGURE)) {
      if (!isFigure(m[0])) continue;
      const at = m.index ?? 0;
      if (at > last) words(s.slice(last, at), first && last === 0, false);
      // Its punctuation goes with it, so no line ever starts with ").".
      last = at + m[0].length;
      const after = /^[^\s\w([]*/.exec(s.slice(last))?.[0] ?? "";
      last += after.length;
      out.push(
        <span
          key={k++}
          className={`${styles.nb} ${flows ? styles.tw : ""}`}
          style={flows ? cssVar("--t", n++) : undefined}
        >
          <span className={styles.fig}>
            <span className={styles.figBar} aria-hidden />
            {m[0]}
          </span>
          {after}
        </span>
      );
    }
    if (last < s.length) words(s.slice(last), first && last === 0, end);
  };
  let last = 0;
  for (const m of text.matchAll(LINK_PATTERN)) {
    const at = m.index ?? 0;
    if (at > last) plain(text.slice(last, at), last === 0, false);
    out.push(
      <Link
        key={k++}
        href={m[2]}
        className={flows ? styles.tl : undefined}
        style={flows ? cssVar("--t", n) : undefined}
      >
        {m[1]}
      </Link>
    );
    n += wordCount(m[1]);
    last = at + m[0].length;
  }
  if (last < text.length) plain(text.slice(last), last === 0, true);
  return <>{out}</>;
}

/** A section's paragraphs, their words arriving one after another; a long
 *  text goes faster, so it is never kept waiting. */
function Flow({ paragraphs }: { paragraphs: string[] }) {
  const counts = paragraphs.map(wordCount);
  const total = counts.reduce((a, b) => a + b, 0);
  const step = Math.min(18, Math.round(1200 / Math.max(total, 1)));
  return (
    <div
      className={`${styles.text} ${styles.reveal}`}
      style={{ "--step": `${step}ms` } as CSSProperties}
    >
      {paragraphs.map((p, i) => (
        <p key={i}>
          <Figures
            text={p}
            flow={counts.slice(0, i).reduce((a, b) => a + b, 0)}
          />
        </p>
      ))}
    </div>
  );
}

/**
 * Where a heading's blue part starts, the homepage's way: after its first
 * comma, otherwise its last two words (one, for a short heading).
 */
function accentFrom(words: string[], heading: string) {
  const comma = heading.indexOf(", ");
  if (comma > 0) return heading.slice(0, comma + 1).split(" ").length;
  if (words.length >= 4) return words.length - 2;
  if (words.length >= 2) return words.length - 1;
  return words.length;
}

/** A heading whose words rise into place, the end of it in blue. */
function Rising({ text, blueFrom }: { text: string; blueFrom?: number }) {
  const words = text.split(" ");
  const from = blueFrom ?? accentFrom(words, text);
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className={styles.w}>
            <span
              className={`${styles.wIn} ${i >= from ? styles.accent : ""}`}
              style={cssVar("--w", i)}
            >
              {w}
            </span>
          </span>
          {i < words.length - 1 && " "}
        </Fragment>
      ))}
    </>
  );
}

type Word = { w: string; href?: string; mark?: boolean; end?: boolean };
type Piece = Word | { pill: string };

/**
 * The summary as words and links, with the highlighted phrase marked and the
 * two photos set into it: at about a third and two thirds of the way, never
 * inside the highlighted phrase.
 */
function sayPieces(text: string, mark: string | undefined, pills: string[]) {
  const words: Word[] = [];
  const push = (s: string) =>
    s
      .split(/\s+/)
      .filter(Boolean)
      .forEach((w) => words.push({ w }));
  let last = 0;
  for (const m of text.matchAll(LINK_PATTERN)) {
    const at = m.index ?? 0;
    push(text.slice(last, at));
    words.push({ w: m[1], href: m[2] });
    last = at + m[0].length;
  }
  push(text.slice(last));

  if (mark) {
    const bare = (w: string) => w.replace(/[.,;:!?]+$/, "");
    const want = mark.split(" ");
    const at = words.findIndex((_, i) =>
      want.every((w, j) => words[i + j] && bare(words[i + j].w) === w)
    );
    if (at >= 0) {
      want.forEach((_, j) => (words[at + j].mark = true));
      words[at + want.length - 1].end = true;
    }
  }

  const spot = (share: number, after: number) => {
    let i = Math.max(after, Math.round(words.length * share));
    // Never inside the highlight, nor between a number and its unit.
    const holds = () =>
      (words[i - 1]?.mark && words[i]?.mark) || /^\d/.test(words[i - 1]?.w);
    while (i < words.length && holds()) i++;
    return i;
  };
  const a = spot(0.3, 3);
  const b = spot(0.68, a + 4);
  const pieces: Piece[] = [];
  words.forEach((w, i) => {
    if (i === a && pills[0]) pieces.push({ pill: pills[0] });
    if (i === b && pills[1]) pieces.push({ pill: pills[1] });
    pieces.push(w);
  });
  return pieces;
}

/**
 * "In short": the answer as one statement, the homepage's way. Its words
 * light up as it is read, two small photos in the sentence wake up in colour,
 * and a lime highlighter sweeps under the phrase that matters. The text is
 * the page's summary, word for word.
 */
function Said({
  text,
  mark,
  pills,
  floats,
}: {
  text: string;
  mark?: string;
  pills: string[];
  floats: { photo: string; icon: LucideIcon }[];
}) {
  const pieces = sayPieces(text, mark, pills);
  const at = (i: number) => cssVar("--p", (i / pieces.length) * 100);
  return (
    <section
      id="in-short"
      className={`${styles.band} ${styles.white} ${styles.statement}`}
    >
      <div className={styles.floats} aria-hidden>
        {floats.map(({ photo, icon: Icon }, i) => (
          <span
            key={photo}
            className={`${styles.float} ${i === 0 ? styles.floatL : styles.floatR}`}
          >
            <span className={styles.floatPhoto}>
              <Image src={photo} alt="" fill sizes="220px" />
            </span>
            <span className={styles.floatBadge}>
              <Icon size={20} />
            </span>
          </span>
        ))}
      </div>
      <p className={`${styles.kicker} ${styles.reveal}`}>In short</p>
      <p className={styles.said}>
        {pieces.map((piece, i) => {
          if ("pill" in piece) {
            return (
              <Fragment key={i}>
                <span className={styles.pill} style={at(i)} aria-hidden>
                  <Image src={piece.pill} alt="" width={96} height={48} />
                </span>{" "}
              </Fragment>
            );
          }
          const cls = [
            styles.lit,
            piece.mark ? styles.mark : "",
            piece.end ? styles.markEnd : "",
          ].join(" ");
          return (
            <Fragment key={i}>
              {piece.href ? (
                <Link href={piece.href} className={cls} style={at(i)}>
                  {piece.w}
                </Link>
              ) : (
                <span className={cls} style={at(i)}>
                  {piece.w}
                </span>
              )}
              {i < pieces.length - 1 && " "}
            </Fragment>
          );
        })}
      </p>
    </section>
  );
}

function Kicker({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <p className={`${styles.kicker} ${styles.reveal}`}>
      <span className={styles.kickerIcon} aria-hidden>
        <Icon size={17} />
      </span>
      {children}
    </p>
  );
}

/** Beside a section: a photo, the page's quoted line on a photo, or a card
 *  with the section's own first figure. */
type Media = { photo: string; quote?: string } | { figure: string } | undefined;

function SectionMedia({
  media,
  icon: Icon,
  heading,
}: {
  media: Media;
  icon: LucideIcon;
  heading: string;
}) {
  if (!media) return null;
  if ("photo" in media) {
    return (
      <figure className={`${styles.media} ${styles.mediaPhoto}`}>
        <Image
          src={media.photo}
          alt=""
          fill
          sizes="(max-width: 999px) 100vw, 50vw"
          className={styles.mediaImg}
        />
        {media.quote ? (
          <figcaption className={`${styles.chip} ${styles.quoteChip}`}>
            <Quote size={22} aria-hidden />
            {media.quote}
          </figcaption>
        ) : (
          <span className={styles.chip} aria-hidden>
            <span className={styles.chipIcon}>
              <Icon size={17} />
            </span>
            {heading}
          </span>
        )}
      </figure>
    );
  }
  return (
    <div className={`${styles.media} ${styles.figCard}`} aria-hidden>
      <span className={styles.figRings} />
      <span className={styles.figIcon}>
        <Icon size={22} />
      </span>
      <span>
        <strong className={styles.figBig}>{media.figure}</strong>
        <span className={styles.figLabel}>{heading}</span>
      </span>
    </div>
  );
}

type ReadCard = { path: string; title: string; note?: string; tile: string };

/** A page to read next: its link text, and the first sentence it opens with. */
function readCard({ path, anchor }: PageLink): ReadCard {
  const page =
    GLOSSARY.find((t) => path === `/glossary/${t.slug}`) ??
    FAQ_PAGES.find((f) => path === `/faq/${f.slug}`) ??
    TOPICS.find((t) => path === `/${t.slug}`);
  return {
    path,
    title: anchor,
    note: page && firstSentence(plainText(page.summary)),
    tile: path.startsWith("/faq/") ? "?" : anchor.charAt(0).toUpperCase(),
  };
}

/** "Keep reading": a photo card for the next page, a card for each term and
 *  related page, across the whole row. */
function KeepReading({
  tone,
  next,
  cards,
  photo,
}: {
  tone: string;
  next?: PageLink;
  cards: ReadCard[];
  /** None when the page has shown them all: the card is then plain ink. */
  photo?: string;
}) {
  const lead = next && readCard(next);
  return (
    <section className={`${styles.band} ${tone}`}>
      <div className={styles.readHead}>
        <div>
          <Kicker icon={ArrowUpRight}>Read next</Kicker>
          <h2 className={styles.h2}>
            <Rising text="Keep reading" />
          </h2>
        </div>
        <ul className={`${styles.chips} ${styles.reveal}`}>
          <li>
            <Link href="/faq">
              All questions
              <ArrowUpRight size={15} aria-hidden />
            </Link>
          </li>
          <li>
            <Link href="/glossary">
              All terms
              <ArrowUpRight size={15} aria-hidden />
            </Link>
          </li>
        </ul>
      </div>
      <div
        className={`${styles.readGrid} ${lead && cards.length ? styles.readTwo : ""}`}
      >
        {lead && (
          <Link
            href={lead.path}
            className={`${styles.nextCard} ${styles.media}`}
          >
            {photo ? (
              <Image
                src={photo}
                alt=""
                fill
                sizes="(max-width: 999px) 100vw, 50vw"
                className={styles.mediaImg}
              />
            ) : (
              <span className={styles.figRings} aria-hidden />
            )}
            <span className={styles.nextText}>
              <small>Next</small>
              <strong>{lead.title}</strong>
            </span>
            <span className={styles.nextArrow} aria-hidden>
              <ArrowUpRight size={22} />
            </span>
          </Link>
        )}
        {cards.length > 0 && (
          <ul className={styles.readCards}>
            {cards.map((card, i) => (
              <li
                key={card.path}
                className={styles.bulletCard}
                style={cssVar("--i", i)}
              >
                <Link href={card.path}>
                  <span className={styles.readTop} aria-hidden>
                    <span className={styles.letter}>{card.tile}</span>
                    <ArrowUpRight size={20} />
                  </span>
                  <strong>{card.title}</strong>
                  {card.note && <span>{card.note}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/**
 * One learn page, flowing like the homepage: a hero with the answer and a
 * picture, the key numbers, the answer in full as a statement, then one
 * full-width section per part (white and grey in turn, text beside a photo
 * or a figure, sides swapping), the questions, where to read next and the
 * sources. Server-rendered, no client JavaScript: the whole text is in the
 * HTML a crawler receives, and the questions open with the browser's own
 * <details>. All motion is CSS.
 */
export function LearnArticle({
  page,
  trail,
  faqs,
  next,
  related,
  faqPageSchema,
  eyebrow,
  accent,
  visual,
  secondary,
  extra,
}: {
  page: LearnPage;
  trail: Crumb[];
  faqs?: QA[];
  /** The next, broader page up the ladder. */
  next?: PageLink;
  related?: PageLink[];
  /** A question page: its own question and summary as FAQPage data. */
  faqPageSchema?: QA;
  eyebrow: string;
  /** The end of the H1 to set in blue. */
  accent?: string;
  visual: ReactNode;
  secondary: { href: string; label: string };
  /** A topic page's key numbers, photo, quoted line and highlight. */
  extra?: TopicExtra;
}) {
  const terms = (page.terms ?? [])
    .map((slug) => GLOSSARY.find((t) => t.slug === slug))
    .filter((t) => t !== undefined);
  const schemaFaqs = [
    ...(faqPageSchema ? [faqPageSchema] : []),
    ...(faqs ?? []),
  ].map((qa) => ({ question: qa.question, answer: plainText(qa.answer) }));

  // After the white statement, sections take grey and white in turn.
  let turn = 1;
  const tone = () => (turn++ % 2 === 0 ? styles.white : styles.grey);
  const total = String(page.sections.length).padStart(2, "0");
  // Its terms, then its related pages, each once and never the next page.
  const cards = [
    ...terms.map((t) => ({ path: `/glossary/${t.slug}`, anchor: t.term })),
    ...(related ?? []),
  ]
    .filter(
      (l, i, all) =>
        l.path !== next?.path && all.findIndex((o) => o.path === l.path) === i
    )
    .map(readCard);

  const photos = photosFor(
    page.h1,
    [extra?.photo, extra?.heroPhoto].filter((p) => p !== undefined)
  );
  const photo = (i: number) => photos[i % photos.length];
  const floats = [0, 1].map((i) => ({
    photo: photo(i),
    icon: iconFor(page.sections[i]?.heading ?? ""),
  }));
  // Text beside a picture, the sides swapping: the page's own photo and line
  // second, a card with the section's figure on the other odd ones, a photo
  // everywhere else. Limits stand alone.
  let nextPhoto = 2;
  const media = page.sections.map((section, index): Media => {
    if (LIMITS.has(section.heading)) return undefined;
    if (index === 1 && extra) return { photo: extra.photo, quote: extra.line };
    const figure = firstFigure(section);
    if (index % 2 === 1 && figure) return { figure };
    return { photo: photo(nextPhoto++) };
  });

  return (
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd(trail)),
        }}
      />
      {schemaFaqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd(schemaFaqs)),
          }}
        />
      )}

      <LearnHero
        trail={trail}
        eyebrow={eyebrow}
        title={page.h1}
        accent={accent}
        summary={<Figures text={firstSentence(page.summary)} />}
        secondary={secondary}
        visual={visual}
      />

      {extra && (
        <section className={styles.facts} aria-label="Key numbers">
          {extra.facts.map((fact, i) => (
            <div
              key={fact.label}
              className={styles.fact}
              style={cssVar("--i", i)}
            >
              <strong>
                <span className={styles.w}>
                  <span className={styles.wIn}>{fact.value}</span>
                </span>
              </strong>
              <span>{fact.label}</span>
            </div>
          ))}
        </section>
      )}

      <Said
        text={page.summary}
        mark={extra?.mark}
        pills={extra?.pills ?? DEFAULT_PILLS}
        floats={floats}
      />

      {page.sections.map((section, index) => {
        const limits = LIMITS.has(section.heading);
        const Icon = limits ? Info : iconFor(section.heading);
        const beside = media[index];
        return (
          <section
            key={section.heading}
            id={anchorOf(section.heading)}
            className={`${styles.band} ${tone()} ${limits ? styles.limitsBand : ""}`}
          >
            <div
              className={`${styles.split} ${beside ? "" : styles.splitSolo}`}
              data-flip={beside && index % 2 === 1 ? "" : undefined}
            >
              <div className={styles.copy}>
                <Kicker icon={Icon}>
                  {String(index + 1).padStart(2, "0")} / {total}
                </Kicker>
                <h2 className={styles.h2}>
                  <Rising text={section.heading} />
                </h2>
                {section.paragraphs.length > 0 && (
                  <Flow paragraphs={section.paragraphs} />
                )}
                {section.bullets && (
                  <ul className={styles.points}>
                    {section.bullets.map((b, i) => (
                      <li
                        key={i}
                        className={styles.bulletCard}
                        style={cssVar("--i", i)}
                      >
                        <span className={styles.tick} aria-hidden>
                          <Check size={16} />
                        </span>
                        <span>
                          <Figures text={b} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <SectionMedia
                media={beside}
                icon={Icon}
                heading={section.heading}
              />
            </div>
          </section>
        );
      })}

      {faqs && faqs.length > 0 && (
        <section id="questions" className={`${styles.band} ${tone()}`}>
          <div className={styles.head}>
            <div>
              <Kicker icon={CircleHelp}>Questions</Kicker>
              <h2 className={styles.h2}>
                <Rising text="Questions, answered" />
              </h2>
            </div>
            <div className={`${styles.qaList} ${styles.reveal}`}>
              {faqs.map((qa) => (
                <details
                  key={qa.question}
                  className={styles.qa}
                  open={faqs.length === 1}
                >
                  <summary>
                    <h3>{qa.question}</h3>
                    <span className={styles.qaIcon} aria-hidden>
                      <Plus size={18} />
                    </span>
                  </summary>
                  <p>
                    <Figures text={qa.answer} />
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {(cards.length > 0 || next) && (
        <KeepReading
          tone={tone()}
          next={next}
          cards={cards}
          photo={photos[nextPhoto]}
        />
      )}

      {page.sources && page.sources.length > 0 && (
        <section
          id="sources"
          className={`${styles.band} ${styles.slim} ${tone()}`}
        >
          <div className={styles.head}>
            <div>
              <Kicker icon={BookOpenCheck}>Sources</Kicker>
              <h2 className={styles.h2}>
                <Rising text="Where the numbers come from" />
              </h2>
            </div>
            <ol className={`${styles.sources} ${styles.reveal}`}>
              {page.sources.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <LearnCta />
    </article>
  );
}

/** The closing call to action under every learn page. */
export function LearnCta() {
  return (
    <aside className={`${styles.cta} ${styles.reveal}`}>
      <span className={styles.ctaRings} aria-hidden />
      <div>
        <h2 className={styles.h2}>
          <Rising
            text="Run maternal monitoring at your hospital."
            blueFrom={3}
          />
        </h2>
        <p>
          Register your hospital, add your staff and enrol your first mother.
          NGOs can apply to run band programmes and ambulances.
        </p>
      </div>
      <div className={styles.ctaActions}>
        <Link href="/register" className={styles.ctaPrimary}>
          Register your hospital
        </Link>
        <Link href="/register/ngo" className={styles.ctaSecondary}>
          Apply as an NGO
          <ArrowUpRight size={18} aria-hidden />
        </Link>
      </div>
    </aside>
  );
}
