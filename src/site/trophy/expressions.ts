import { BEHAVIOURS as BALL, type Beat } from "../mascot/expressions";
import type { TrophyApi } from "./trophy-face";

type TBeat = [number, (f: TrophyApi) => void];
const OWN = {
  happy: { ...BALL.happy, note: "Smiles with its lids, and a hop" },
  yes: { ...BALL.yes, note: "A nod: it sinks into its base twice" },
  champion: { label: "Champion", note: "A victory leap with a twist: it lands on one corner and rocks to rest", beats: [[0, f => { f.squint(true); f.look(0, 8); }], [60, f => f.hop(50, 7)], [1500, f => { f.squint(false); f.look(0, 0, "smooth"); }]] },
  wobble: { label: "Wobble", note: "Nudged: it tips onto a corner and rattles to rest", beats: [[0, f => { f.rock(6); f.look(-12, 4); }], [520, f => f.blink()], [1200, f => f.look(0, 0, "smooth")]] },
  proud: { label: "Proud", note: "Stands tall, chin up, a slow blink", beats: [[0, f => { f.puff(true); f.look(0, 14, "smooth"); }], [700, f => f.blink({ slow: true })], [1700, f => { f.puff(false); f.look(0, 0, "smooth"); }]] },
} satisfies Record<string, { label: string; note: string; beats: TBeat[] }>;

export const BEHAVIOURS: Record<string, { label: string; note: string; beats: Array<Beat | TBeat> }> = { ...BALL, ...OWN };
type TrophyBehaviour = keyof typeof BALL | keyof typeof OWN;
export const ORDER = Object.keys(BEHAVIOURS) as TrophyBehaviour[];
export const length = (name: TrophyBehaviour) => Math.max(...BEHAVIOURS[name].beats.map(b => b[0])) + 900;

export function perform(name: TrophyBehaviour, f: TrophyApi) {
  const ids = BEHAVIOURS[name].beats.map(([at, run]) => window.setTimeout(() => (run as (f: TrophyApi) => void)(f), at));
  return () => ids.forEach(clearTimeout);
}
