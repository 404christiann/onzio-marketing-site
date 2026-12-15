import type { FaceApi } from "./face";

export type Beat = [number, (f: FaceApi) => void];
export const BEHAVIOURS = {
  rest: { label: "Rest", note: "Micro-saccades and a blink", beats: [[0, f => f.look(1.5, -1)], [900, f => f.blink()], [1700, f => f.look(-1, 1)]] },
  curious: { label: "Curious", note: "Darts up and right, double blink", beats: [[0, f => f.look(24, 14)], [140, f => f.blink({ twice: true })], [1500, f => f.look(0, 0, "smooth")]] },
  thinking: { label: "Thinking", note: "Drifts up and left, a slow blink", beats: [[0, f => f.look(-22, 22, "smooth")], [1000, f => f.look(-14, 27, "smooth")], [1900, f => f.blink({ slow: true })], [2700, f => f.look(0, 0, "smooth")]] },
  happy: { label: "Happy", note: "Smiles with its lids, and a hop", beats: [[0, f => f.squint(true)], [60, f => f.hop(34)], [1300, f => f.squint(false)]] },
  excited: { label: "Excited", note: "Two quick hops, a double blink", beats: [[0, f => { f.look(0, 10); f.hop(26); }], [200, f => f.blink({ twice: true })], [560, f => f.hop(22)], [1200, f => f.look(0, 0)]] },
  surprised: { label: "Surprised", note: "Eyes snap up, a startled jump", beats: [[0, f => { f.look(0, 24); f.hop(16); }], [800, f => f.blink()], [1400, f => f.look(0, 0, "smooth")]] },
  yes: { label: "Yes", note: "A nod: the ball dips into the ground twice", beats: [[0, f => { f.look(0, -16); f.nod(); }], [300, f => f.look(0, 6)], [560, f => { f.look(0, -16); f.nod(); }], [860, f => f.look(0, 0)]] },
  no: { label: "No", note: "Left, right, left", beats: [[0, f => f.look(-24, 0)], [220, f => f.look(24, 0)], [440, f => f.look(-24, 0)], [700, f => f.look(0, 0)]] },
  confused: { label: "Confused", note: "Looks one way, then the other", beats: [[0, f => f.look(-26, 4)], [800, f => f.look(26, 4)], [1500, f => f.blink({ slow: true })], [2300, f => f.look(0, 0, "smooth")]] },
  sleepy: { label: "Sleepy", note: "Eyes sink, two slow blinks", beats: [[0, f => f.look(0, -14, "smooth")], [300, f => f.blink({ slow: true })], [1300, f => f.blink({ slow: true })], [2400, f => f.look(0, 0, "smooth")]] },
  shy: { label: "Shy", note: "Looks away, peeks, looks away", beats: [[0, f => f.look(-24, -16)], [600, f => f.blink()], [1150, f => f.look(-3, -2, "smooth")], [1800, f => f.look(-26, -18)], [2700, f => f.look(0, 0, "smooth")]] },
  listening: { label: "Listening", note: "Leans its gaze aside, slow blink", beats: [[0, f => f.look(28, 2, "smooth")], [1700, f => f.blink({ slow: true })], [2700, f => f.look(0, 0, "smooth")]] },
  searching: { label: "Searching", note: "A scan of quick saccades", beats: [[0, f => f.look(-26, 10)], [380, f => f.look(-6, 16)], [760, f => f.look(18, 8)], [1140, f => f.look(28, -8)], [1520, f => f.blink()], [1600, f => f.look(0, 0)]] },
} satisfies Record<string, { label: string; note: string; beats: Beat[] }>;
type BehaviourName = keyof typeof BEHAVIOURS;
export const ORDER = Object.keys(BEHAVIOURS) as BehaviourName[];
export const length = (name: BehaviourName) => Math.max(...BEHAVIOURS[name].beats.map(b => b[0])) + 900;

export function perform(name: BehaviourName, f: FaceApi) {
  const ids = BEHAVIOURS[name].beats.map(([at, run]) => window.setTimeout(() => run(f), at));
  return () => ids.forEach(clearTimeout);
}

