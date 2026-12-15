"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { getAssistantDictionary } from "@/i18n/assistant";
import type { Locale } from "@/i18n/locales";
import { viewContentAttributes, type ViewContentName } from "@/lib/tracking/view-content";
import { headlinesFor, jobsFor, type Job } from "./jobs";
import { useLocale } from "../locale-context";
import { VOICE_ID } from "../chat/script";
import { ChatTile } from "./chat-tile";
import { PostScoreScene } from "./post-score";
import { REFLECTION } from "./reflection";
import o from "./one-at-a-time.module.css";

const TONES = ["grass", "night", "lime"] as const;
const VIEW_CONTENT = { teams: "teams_features", leagues: "leagues_features" } as const satisfies Record<Job["group"], ViewContentName>;
/** How long the old job stays under the new one while it dissolves in (the switch in one-at-a-time.module.css). */
const LEAVE_MS = 520;

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * About how long a job's scene takes to play through, in ms, from the moment it is on screen: the chat's own pace
 * (chat/use-chat.ts PACE) up to the end of the page reflection's hold (chat-tile.tsx), or the Post a score script
 * (post-score.tsx). The fill runs on this and pauses while the chat is paused.
 */
function playTime(job: Job, locale: Locale): number {
  if (job.preview === "capture") return 14500;
  const { audience, id } = job.preview;
  const q = getAssistantDictionary(locale).scripts[audience].questions.find(question => question.id === id);
  const words = q ? q.answer.split(" ").length : 14;
  const voice = VOICE_ID[audience] === id ? 2800 : 0;
  const chat = 900 + voice + 1100 + 450 + 1700 + words * 45 + 250 + 2600 + 240;
  return chat + (REFLECTION[id] ? 900 + 4600 : 3000);
}

function useCycle(jobs: Job[], locale: Locale) {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const box = stage.current;
    if (!box) return;
    const still = reduced();
    const total = playTime(jobs[index], locale);
    let elapsed = 0, last = 0, seen = false, frame = 0;
    const paint = (p: number) => root.current?.querySelectorAll<HTMLElement>("[data-fill]").forEach(el => el.style.setProperty("--p", String(el.dataset.fill === String(index) ? p : 0)));
    if (still) { paint(1); return; }
    const io = new IntersectionObserver(([entry]) => { seen = entry.intersectionRatio >= 0.5; }, { threshold: [0, 0.5, 1] });
    io.observe(box);
    const tick = (now: number) => {
      const held = !seen || document.hidden || box.querySelector("[data-paused]") !== null || box.matches(":hover");
      if (last && !held) elapsed += now - last;
      last = now;
      const p = Math.min(1, elapsed / total);
      paint(p);
      if (p >= 1) { if (auto) setIndex(i => (i + 1) % jobs.length); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); io.disconnect(); };
  }, [index, auto, jobs, locale]);

  const choose = (i: number) => { setAuto(false); setIndex((i + jobs.length) % jobs.length); };
  return { index, auto, choose, stage, root, still: reduced() };
}

function Scene({ job }: { job: Job }) {
  if (job.preview === "capture") return <div className={o.fill} data-ss-fill=""><PostScoreScene /></div>;
  return <ChatTile audience={job.preview.audience} id={job.preview.id} fitExchange />;
}

/** Arrow keys move between the choices, as a tab list should; Home and End jump to the ends. */
function keys(event: KeyboardEvent, index: number, count: number, choose: (i: number) => void) {
  let to = -1;
  if (event.key === "ArrowRight") to = (index + 1) % count;
  else if (event.key === "ArrowLeft") to = (index - 1 + count) % count;
  else if (event.key === "Home") to = 0;
  else if (event.key === "End") to = count - 1;
  if (to < 0) return;
  event.preventDefault();
  choose(to);
  (event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[to])?.focus();
}

export function OneAtATime({ group }: { group: Job["group"] }) {
  const locale = useLocale();
  const headlineFor = headlinesFor[locale];
  const [jobs] = useState(() => jobsFor(group, locale));
  const { index, choose, stage, root, still } = useCycle(jobs, locale);
  const job = jobs[index];
  const id = `one-${group}`;

  // The new job dissolves in on top of the old one, which stays whole underneath until it is covered. Only the latest
  // leaver is kept, so quick clicks never stack layers.
  const [view, setView] = useState({ cur: index, prev: null as number | null, dir: 1, n: 0 });
  if (view.cur !== index) {
    const forward = index > view.cur ? !(view.cur === 0 && index === jobs.length - 1) : view.cur === jobs.length - 1 && index === 0;
    setView({ cur: index, prev: view.cur, dir: forward ? 1 : -1, n: view.n + 1 });
  }
  useEffect(() => {
    if (view.prev === null) return;
    const t = window.setTimeout(() => setView(v => (v.n === view.n ? { ...v, prev: null } : v)), LEAVE_MS);
    return () => clearTimeout(t);
  }, [view.n, view.prev]);
  const layers = [
    ...(view.prev !== null ? [{ i: view.prev, key: `out-${view.n}`, leaving: true }] : []),
    { i: view.cur, key: `in-${view.n}`, leaving: false },
  ];

  // The pills wrap onto more than one row, so the indicator is placed on the chosen pill by measure and glides there
  // on transform and width.
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const place = () => {
      const tabs = el.querySelectorAll<HTMLElement>("[role=tab]");
      const put = (prefix: string, i: number) => {
        const t = tabs[i]?.parentElement;
        if (!t) return;
        el.style.setProperty(`--${prefix}x`, `${t.offsetLeft}px`);
        el.style.setProperty(`--${prefix}y`, `${t.offsetTop}px`);
        el.style.setProperty(`--${prefix}w`, `${t.offsetWidth}px`);
        el.style.setProperty(`--${prefix}h`, `${t.offsetHeight}px`);
      };
      put("i", index);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => observer.disconnect();
  }, [index]);

  const tab = (j: Job, i: number, className: string, body: React.ReactNode) => (
    <button
      key={j.title}
      type="button"
      role="tab"
      className={className}
      aria-selected={i === index}
      aria-controls={`${group}-panel`}
      tabIndex={i === index ? 0 : -1}
      data-still={still || undefined}
      onClick={() => choose(i)}
    >
      {body}
    </button>
  );

  return (
    <section className={o.section} ref={root} data-variant="track" aria-labelledby={id} {...viewContentAttributes(VIEW_CONTENT[group])}>
      <div className={o.wrap}>
        <div className={o.duo}>
            <div className={o.duoText}>
              <h2 className={o.h2} id={id}>{headlineFor[group]}</h2>
              <div className={o.duoLines} aria-hidden="true">
                {layers.map(layer => <p key={layer.key} className={o.duoLine} data-leaving={layer.leaving || undefined}>{jobs[layer.i].line}</p>)}
              </div>
            </div>
            <div className={o.duoStage}>
            <div
              className={o.track} role="tablist" aria-label={headlineFor[group]} ref={track}
              style={{ "--cols": jobs.length > 4 ? 3 : jobs.length } as CSSProperties}
              onKeyDown={e => keys(e, index, jobs.length, choose)}
            >
              <span className={o.trackInd} aria-hidden="true" />
              {jobs.map((j, i) => (
                <span key={j.title} role="presentation" className={o.trackCell}>{tab(j, i, o.trackTab, <span>{j.title}</span>)}</span>
              ))}
            </div>
            <article className={o.card} data-tone={TONES[index % TONES.length]} id={`${group}-panel`} role="tabpanel" aria-label={job.title} ref={stage}>
              {TONES.map(tone => <span key={tone} className={o.cardTone} data-tone={tone} data-on={TONES[index % TONES.length] === tone || undefined} aria-hidden="true" />)}
              <div className={o.layers} style={{ "--dir": view.dir } as CSSProperties}>
                {layers.map(layer => {
                  const j = jobs[layer.i];
                  return (
                    <div key={layer.key} className={o.layer} data-leaving={layer.leaving || undefined} aria-hidden={layer.leaving || undefined} inert={layer.leaving || undefined}>
                      <div className={o.cardHead}>
                        <p className={o.cardLabel}><span className={o.cardDot} aria-hidden="true" />{j.title}</p>
                        <h3 className={o.cardTitle}>{j.line}</h3>
                      </div>
                      <div className={o.photo}><div className={o.scene}><Scene job={j} /></div></div>
                    </div>
                  );
                })}
              </div>
            </article>
            <div className={o.controls}>
              <div className={o.dots}>
                {jobs.map((j, i) => (
                  <button key={j.title} type="button" tabIndex={-1} aria-hidden="true" data-on={i === index || undefined} onClick={() => choose(i)}><i data-fill={i} /></button>
                ))}
              </div>
            </div>
            </div>
        </div>
      </div>
    </section>
  );
}
