"use client";

import { useRef, type CSSProperties, type MouseEvent } from "react";
import { Minus } from "@phosphor-icons/react/dist/ssr";
import s from "./site.module.css";

type Item = { q: string; a: string };

/* The answer's height opens a little slower than it closes. Height is the one layout property animated here, since an
   accordion has no transform equivalent, and only on the answer's own clip box, so the question and its focus ring are
   never clipped. */
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const OPEN_MS = 300;
const CLOSE_MS = 240;

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Faq({ headline, items }: { headline: string; items: Item[] }) {
  const refs = useRef<(HTMLDetailsElement | null)[]>([]);
  const anims = useRef(new Map<HTMLDetailsElement, Animation>());

  /* While a question moves, the browser's scroll anchoring would scroll the page to hold a question below it still, so the
     one you tapped would slide up under the nav. Anchoring is off until the last move ends and its layout has settled. */
  function holdScroll() {
    document.documentElement.style.overflowAnchor = "none";
  }
  function releaseScroll() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (anims.current.size === 0) document.documentElement.style.overflowAnchor = "";
    }));
  }

  function setExpanded(el: HTMLDetailsElement, expand: boolean) {
    if ((el.dataset.expanded === "true") === expand) return;
    el.dataset.expanded = String(expand);
    holdScroll();
    const panel = el.lastElementChild as HTMLElement;

    const from = el.open ? panel.getBoundingClientRect().height : 0;
    anims.current.get(el)?.cancel();
    anims.current.delete(el);
    el.open = true;
    const full = panel.getBoundingClientRect().height;
    const to = expand ? full : 0;

    if (reducedMotion() || from === to) {
      el.open = expand;
      releaseScroll();
      return;
    }

    // A reversal covers part of the distance, so it takes that part of the time.
    const share = Math.min(1, Math.abs(to - from) / Math.max(1, full));
    const duration = Math.max(120, (expand ? OPEN_MS : CLOSE_MS) * share);
    // Held at the end until onfinish lets go, so no frame can show the answer's natural height between the two.
    const anim = panel.animate({ height: [`${from}px`, `${to}px`] }, { duration, easing: EASE, fill: "forwards" });
    anims.current.set(el, anim);
    anim.onfinish = () => {
      anims.current.delete(el);
      if (!expand) el.open = false;
      anim.cancel();
      releaseScroll();
    };
  }

  function onSummaryClick(event: MouseEvent<HTMLElement>, index: number) {
    event.preventDefault();
    const el = refs.current[index];
    if (!el) return;
    const expand = el.dataset.expanded !== "true";
    if (expand) refs.current.forEach(other => other && other !== el && setExpanded(other, false));
    setExpanded(el, expand);
  }

  /** In-page search can open a question without a click, so follow it. */
  function onToggle(index: number) {
    const el = refs.current[index];
    if (el && !anims.current.has(el)) el.dataset.expanded = String(el.open);
  }

  const half = Math.ceil(items.length / 2);
  return (
    <section className={`${s.wrap} ${s.section}`} id="faq" aria-labelledby="site-faq">
      <h2 className={`${s.h2} ${s.faqTitle}`} id="site-faq" data-reveal>{headline}</h2>
      <div className={s.faq}>
        {[items.slice(0, half), items.slice(half)].map((column, c) => (
          <div key={c} className={s.faqCol}>
            {column.map((item, i) => {
              const index = c * half + i;
              return (
                <details
                  key={item.q}
                  // data-expanded is set here, after hydration, so a question opened before then (or with no script)
                  // still shows its answer through the plain [open] rules.
                  ref={el => {
                    refs.current[index] = el;
                    if (el && !el.dataset.expanded) el.dataset.expanded = String(el.open);
                  }}
                  className={s.faqItem}
                  data-reveal
                  style={{ "--i": Math.min(i + c, 3) } as CSSProperties}
                  onToggle={() => onToggle(index)}
                >
                  <summary onClick={event => onSummaryClick(event, index)}>
                    <span className={s.faqQ}>{item.q}</span>
                    <span className={s.faqIcon} aria-hidden="true">
                      <Minus className={s.faqBar} size={20} weight="regular" />
                      <Minus className={`${s.faqBar} ${s.faqBarTurn}`} size={20} weight="regular" />
                    </span>
                  </summary>
                  <div className={s.faqPanel}>
                    <div className={s.faqA}>
                      <p>{item.a}</p>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
