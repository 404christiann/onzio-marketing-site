import type { TrophyApi } from "../trophy/trophy-face";

/* How the trophy arrives in the Leagues hero: it moves the trophy's slot with WAAPI, drives the trophy's own physics on
   timers, and returns the moment it lands, knocking the last word. Distances are in em of the headline, times in ms. */

type IntroCtx = {
  t: TrophyApi;
  mover: HTMLElement | null;
  run: (el: Element | null, frames: Keyframe[], opts: KeyframeAnimationOptions) => void;
  at: (ms: number, fn: () => void) => void;
};

/** Easings that are the real curves: a free fall (distance ∝ t²) and a throw up (the same, mirrored). */
const FALL = "cubic-bezier(.333, 0, .667, .333)", RISE = "cubic-bezier(.333, .667, .667, 1)";

/** It falls from above the line in a real free fall, its shadow gathering on the ground as it nears. It lands with a squash and a small bounce, and the thump knocks the word. Returns the moment it lands. */
export function dropIntro({ t, mover, run, at }: IntroCtx): number {
  const start = 700, fall = 470, height = 2.6, bounce = 170;
  t.ground(0); t.look(-6, -16, "instant");
  run(mover, [
    { transform: `translateY(${-height}em)`, opacity: 0, easing: FALL },
    { transform: `translateY(${-height * .96}em)`, opacity: 1, offset: .2, easing: FALL },
    { transform: "none", opacity: 1 },
  ], { duration: fall, delay: start, fill: "both" });
  // The small bounce off the landing, up and down under the same gravity.
  run(mover, [
    { transform: "none", easing: RISE }, { transform: "translateY(-.07em)", easing: FALL }, { transform: "none" },
  ], { duration: bounce, delay: start + fall });
  at(start + fall * .45, () => t.ground(1));
  at(start + fall, () => t.nod());
  at(start + fall + bounce, () => t.rock(-3));
  return start + fall;
}
