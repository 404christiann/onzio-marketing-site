import type { FaceApi } from "./face";

const SPOTS: Array<[number, number]> = [[0, 0], [24, 10], [-26, 6], [12, -20], [-16, -14], [30, -4], [0, 16]];

/** `every` is the hold between darts, in ms ([min, max]). Returns a stop function. */
export function startSaccades(face: FaceApi, { every = [2000, 4000] as [number, number], blinkChance = .5, blinks = [3200, 6000] as [number, number] } = {}) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  let at: [number, number] = [0, 0], id = 0, blinkId = 0, alive = true;
  const blink = () => { if (!alive) return; face.blink({ twice: Math.random() < .18 }); blinkId = window.setTimeout(blink, blinks[0] + Math.random() * (blinks[1] - blinks[0])); };
  blinkId = window.setTimeout(blink, blinks[0] * .6);
  const step = () => {
    if (!alive) return;
    let next: [number, number];
    do next = SPOTS[Math.floor(Math.random() * SPOTS.length)]; while (next === at);
    if (Math.hypot(next[0] - at[0], next[1] - at[1]) > 30 && Math.random() < blinkChance) face.blink();
    face.look(next[0], next[1], "saccade");
    at = next;
    id = window.setTimeout(step, every[0] + Math.random() * (every[1] - every[0]));
  };
  id = window.setTimeout(step, every[0]);
  return () => { alive = false; clearTimeout(id); clearTimeout(blinkId); face.look(0, 0, "smooth"); };
}
