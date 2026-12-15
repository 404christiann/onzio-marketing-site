import { BALL_SHAPE, type FaceApi } from "../mascot/face";

/* How the ball arrives in the Teams hero: a frame loop moves it across the line and turns it by distance / radius, so it
   always ends upright on its spot. Distances are in em of the headline, times in ms. */

type BallCtx = {
  f: FaceApi;
  place: (x: number, deg: number) => void;
  show: (ms: number) => void;
  at: (ms: number, fn: () => void) => void;
  loop: (fn: (ms: number) => boolean) => void;
};

/** The ball's radius in em: its box is the 1.15em slot. */
const R = BALL_SHAPE.r * 1.15;
const turn = (x: number) => x / R * 180 / Math.PI;
/** From its spot to touching the word's full stop: its own inset in the slot, the slot's margin and the stop's side bearing. */
const GAP = .2;

/** Passed in along the ground, it rolls (turning exactly as far as it travels) and slows under rolling resistance, but it's still going when it reaches the word. It knocks into it, bounces back at 42% of its speed and rolls to a stop on its spot. Returns when it knocks the word and when it is at rest. */
export function passIntro({ f, place, show, at, loop }: BallCtx): { knock: number; settled: number } {
  const start = 600, from = 2.3, a = 2.8, e = .42;
  // Worked back from the end: rolling back GAP to a stop needs `out`; that's e of the speed it hits with, `hit`.
  const out = Math.sqrt(2 * a * GAP), hit = out / e, v0 = Math.sqrt(hit * hit + 2 * a * (from + GAP));
  const t1 = (v0 - hit) / a, t2 = out / a;
  const x = (s: number) => s < t1 ? from - (v0 * s - a * s * s / 2) : s < t1 + t2 ? -GAP + out * (s - t1) - a * (s - t1) ** 2 / 2 : 0;
  place(from, turn(from)); show(start - 120); f.look(-30, -8, "instant");
  loop(ms => { const s = (ms - start) / 1000; if (s < 0) return true; const p = x(s); place(p, turn(p)); return s < t1 + t2; });
  at(start + t1 * 1000, () => { f.nod(); f.blink(); });
  return { knock: start + t1 * 1000, settled: start + (t1 + t2) * 1000 };
}
