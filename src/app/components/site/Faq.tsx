"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Plus } from "lucide-react";
import { FAQS } from "../faqData";
import { EASE, Heading, Reveal, Stagger, StaggerItem } from "./motion";
import ui from "./site.module.css";
import s from "./Faq.module.css";

/**
 * Common questions (`#faq`). The same list feeds the page's FAQPage data in
 * `page.tsx`, so what search engines read and what people see cannot differ.
 */
export function Faq() {
  const [open, setOpen] = useState<string | null>(FAQS[0].id);
  return (
    <section
      id="faq"
      className={`${ui.section} ${ui.white}`}
      aria-labelledby="faq-title"
    >
      <div className={s.layout}>
        <div className={s.head}>
          <Reveal>
            <p className={ui.eyebrow}>Questions</p>
          </Reveal>
          <Heading id="faq-title" text="Asked [[before anyone signs up.]]" />
          <Reveal delay={0.1}>
            <p className={ui.lead}>
              About keeping data apart, fitting in with how a hospital works,
              and what happens after the birth.
            </p>
            <Link href="/faq" className={`${ui.link} ${s.all}`}>
              All questions and answers
              <ArrowUpRight size={18} aria-hidden />
            </Link>
          </Reveal>
        </div>

        <Stagger className={s.list}>
          {FAQS.map((faq) => {
            const isOpen = open === faq.id;
            return (
              <StaggerItem key={faq.id} className={s.item}>
                <h3 className={s.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`${faq.id}-a`}
                    onClick={() => setOpen(isOpen ? null : faq.id)}
                  >
                    {faq.question}
                    <span className={s.plus} aria-hidden>
                      <Plus size={20} />
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      id={`${faq.id}-a`}
                      className={s.a}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.5, ease: EASE }}
                    >
                      <p>{faq.answer}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
