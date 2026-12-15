"use client";

import { useEffect, type ReactNode, type RefObject } from "react";
import { getContent } from "../shared/content";
import { useLocale } from "../locale-context";
import h from "./hero.module.css";

export type Group = "teams" | "leagues";

export function HeroFrame({ group, titleId, heroRef, className, children }: {
  group: Group;
  titleId: string;
  heroRef: RefObject<HTMLElement | null>;
  className: string;
  children: ReactNode;
}) {
  const content = getContent(useLocale());
  const card = content.lands[group];
  const label = content.nav.links.find(link => "href" in link && link.href.endsWith(`/${group}`))?.label ?? group;
  return (
    <section ref={heroRef} className={`${h.hero} ${className}`} aria-labelledby={titleId}>
      <div className={h.inner}>
        <p className={h.mark} data-part="mark"><b>Onzio</b> <span>{label.toLowerCase()}</span></p>
        {children}
        <p className={h.body} data-part="after">{card.body}</p>
      </div>
    </section>
  );
}

export function usePlayInView(ref: RefObject<HTMLElement | null>, play: (el: HTMLElement) => () => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      stop = play(el);
    }, { threshold: .35 });
    io.observe(el);
    return () => { io.disconnect(); stop?.(); };
  }, [ref, play]);
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
