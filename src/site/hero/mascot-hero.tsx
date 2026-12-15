"use client";

import { useCallback, useRef, type CSSProperties } from "react";
import { Check } from "@phosphor-icons/react";
import { getContent } from "../shared/content";
import { useLocale } from "../locale-context";
import { Face, type FaceApi } from "../mascot/face";
import { startSaccades } from "../mascot/gaze";
import { TrophyFace, type TrophyApi } from "../trophy/trophy-face";
import { passIntro } from "./ball-intros";
import { dropIntro } from "./trophy-intros";
import { HeroFrame, reducedMotion, usePlayInView, type Group } from "./hero-frame";
import h from "./hero.module.css";

/** Confetti: green dots thrown up and out from the hop's apex. Angle in degrees (0 = right, -90 = up), distance and size in em. */
const BITS = [
  { a: -160, d: .78, s: .09, c: "#0b7a43" }, { a: -138, d: .62, s: .07, c: "#c8f169" }, { a: -118, d: .86, s: .1, c: "#3fae5f" },
  { a: -100, d: .7, s: .06, c: "#9be2b4" }, { a: -82, d: .92, s: .09, c: "#053d22" }, { a: -64, d: .66, s: .07, c: "#3fae5f" },
  { a: -44, d: .84, s: .1, c: "#c8f169" }, { a: -24, d: .6, s: .06, c: "#0b7a43" }, { a: -8, d: .74, s: .08, c: "#9be2b4" },
  { a: -176, d: .5, s: .06, c: "#3fae5f" },
];

// Beats, in ms from the moment the hero is in view. The hop is physics (face.hop): a 110ms crouch, then up and down
// under gravity, so its apex lands on `apex` and it touches down just before the badge.
const T = { words: 80, wordStagger: 60, after: 900, apex: 2290, land: 2560 };

/** After the trophy lands (TROPHY.happy after it), the happy hop (34): 120ms crouch, 180ms up, 180ms down. */
const TROPHY = { look: 520, happy: 700, squintOff: 1850, idle: 2100, apex: 1000, touch: 1180 };
/** The same for the ball after its intro: its happy hop is 110ms crouch, then ~160ms up and down. */
const BALL = { look: 350, happy: 450, squintOff: 1600, idle: 1850, apex: 740, touch: 1010 };

export function MascotHero({ group }: { group: Group }) {
  const ref = useRef<HTMLElement>(null), face = useRef<FaceApi>(null), trophy = useRef<TrophyApi>(null);
  const title = getContent(useLocale()).lands[group].title;
  const words = title.split(" ");
  const last = words.pop() ?? "";
  const titleId = `hero-a-${group}`;

  const play = useCallback((root: HTMLElement) => {
    if (reducedMotion()) return () => {};
    const q = (sel: string) => root.querySelector<HTMLElement>(sel);
    const anims: Animation[] = [];
    const run = (el: Element | null, frames: Keyframe[], opts: KeyframeAnimationOptions) => { if (el) anims.push(el.animate(frames, opts)); };
    const ease = "cubic-bezier(.22, .61, .36, 1)";

    run(q("[data-part=mark]"), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "both" });
    root.querySelectorAll(`.${h.w}`).forEach((w, n) => run(w,
      [{ opacity: 0, transform: "translateX(.4em)" }, { opacity: 1, transform: "none" }],
      { duration: 300, delay: T.words + n * T.wordStagger, easing: "cubic-bezier(.25, .46, .45, .94)", fill: "both" }));
    root.querySelectorAll("[data-part=after]").forEach((el, n) => run(el,
      [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }],
      { duration: 600, delay: T.after + n * 80, easing: "ease", fill: "both" }));

    const timers: number[] = [], frames: number[] = [];
    let alive = true;
    let stopGaze = () => {};
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const mover = q(`.${h.mover}`), word = q(`.${h.lastWord}`);
    const knock = (ms: number) => {
      run(word, [{ transform: "none" }, { transform: "translateY(.04em) scale(.97)", offset: .3 }, { transform: "none" }], { duration: 320, delay: ms, easing: ease });
      if (word) anims.push(word.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: ms + 20, easing: "ease", fill: "both", pseudoElement: "::after" }));
    };
    const t = trophy.current, f = face.current;
    let apex = T.apex, land = T.land;
    if (group === "leagues") {
      if (t) {
        const landed = dropIntro({ t, mover, run, at });
        knock(landed);
        apex = landed + TROPHY.apex; land = landed + TROPHY.touch;
        at(landed + 40, () => t.blink());
        at(landed + TROPHY.look, () => t.look(0, 0));
        at(landed + TROPHY.happy, () => { t.squint(true); t.hop(34); });
        at(landed + TROPHY.squintOff, () => t.squint(false));
        at(landed + TROPHY.idle, () => { stopGaze = startSaccades(t, { every: [2400, 4800] }); });
      }
    } else {
      if (f) {
        const t0 = performance.now();
        const { knock: knocked, settled } = passIntro({
          f, at,
          place: (x, deg) => { if (mover) mover.style.transform = Math.abs(x) > .0005 ? `translateX(${x.toFixed(4)}em)` : ""; f.roll?.(deg); },
          show: ms => run(mover, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: ms, easing: "ease-out", fill: "both" }),
          loop: fn => { const tick = (now: number) => { if (alive && fn(now - t0)) frames.push(requestAnimationFrame(tick)); }; frames.push(requestAnimationFrame(tick)); },
        });
        knock(knocked);
        // The happy ending waits for it to be still (it may still be rolling back after the knock).
        const end = Math.max(knocked, settled - BALL.happy + 250);
        apex = end + BALL.apex; land = end + BALL.touch;
        at(end + BALL.look, () => f.look(0, 0));
        at(end + BALL.happy, () => { f.squint(true); f.hop(34); });
        at(end + BALL.squintOff, () => f.squint(false));
        at(end + BALL.idle, () => { stopGaze = startSaccades(f, { every: [2400, 4800] }); });
      }
    }
    root.querySelectorAll(`.${h.bit}`).forEach((bit, n) => {
      const { a, d } = BITS[n];
      const x = Math.cos(a * Math.PI / 180) * d, y = Math.sin(a * Math.PI / 180) * d - .35;
      run(bit, [
        { opacity: 1, transform: "translate(0, -.35em) scale(.4)" },
        { opacity: 1, transform: `translate(${x * .7}em, ${y * .7}em) scale(1)`, offset: .35 },
        { opacity: 0, transform: `translate(${x}em, ${y + .25}em) scale(.6)` },
      ], { duration: 760, delay: apex + (n % 3) * 30, easing: "cubic-bezier(.2, .7, .3, 1)" });
    });
    run(q(`.${h.badge}`), [
      { opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1.18)", offset: .6 }, { opacity: 1, transform: "none" },
    ], { duration: 380, delay: land, easing: "cubic-bezier(.3, 1.3, .5, 1)", fill: "both" });

    root.setAttribute("data-played", "");
    return () => { anims.forEach(a => a.cancel()); timers.forEach(clearTimeout); stopGaze(); f?.ground(1);
      alive = false; frames.forEach(cancelAnimationFrame); f?.roll?.(0); if (mover) mover.style.transform = "";
    };
  }, [group]);
  usePlayInView(ref, play);

  return (
    <HeroFrame group={group} titleId={titleId} heroRef={ref} className={h.mascotHero}>
      <h1 className={h.h1} id={titleId}>
        {words.map((w, n) => <span key={n}><span className={h.w}>{w}</span>{" "}</span>)}
        <span className={h.tail}>
          <span className={h.w}><span className={h.lastWord} data-text={last}>{last}</span></span>
          <span className={`${h.slot} ${group === "leagues" ? h.trophySlot : ""}`} aria-hidden="true">
            {BITS.map((b, n) => <i key={n} className={h.bit} style={{ "--s": `${b.s}em`, "--c": b.c } as CSSProperties} />)}
            <span className={h.mover}>
              <span className={h.bob}>
                <span className={h.cell}>{group === "leagues" ? <TrophyFace ref={trophy} /> : <Face ref={face} />}</span>
                <span className={h.badge}><Check weight="bold" /></span>
              </span>
            </span>
          </span>
        </span>
      </h1>
    </HeroFrame>
  );
}
