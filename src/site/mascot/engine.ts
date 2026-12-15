/* Units are each render's own (the ball's 372px box, the trophy's 1254px box) and seconds; each mascot passes its own
   constants. */

export class Spring {
  v = 0; t: number;
  constructor(public x: number, public k: number, public z: number) { this.t = x; }
  step(dt: number) { const c = 2 * this.z * Math.sqrt(this.k); this.v += (-this.k * (this.x - this.t) - c * this.v) * dt; this.x += this.v * dt; }
  snap(x: number) { this.x = this.t = x; this.v = 0; }
}

export const rad = (d: number) => d * Math.PI / 180;
const easeIn = (k: number) => k * k * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;

/** A blink's timing, ms: the top lid drops, rests shut, lifts. */
const BLINK = { quick: [75, 30, 140], slow: [260, 160, 380] } as const;

export function blinkCurve(t: number, slow: boolean, twice: boolean) {
  const [down, rest, up] = slow ? BLINK.slow : BLINK.quick;
  const one = down + rest + up, i = Math.floor(t / one), u = t - i * one;
  if (i >= (twice ? 2 : 1)) return -1;
  return u < down ? easeIn(u / down) : u < down + rest ? 1 : 1 - easeOut((u - down - rest) / up);
}

/** How a body hops. g: gravity. crouch: the squash it sinks to (for crouchMs) before take-off; launchKick: the squash
    spring's kick as it leaves the ground. In flight it stretches with its speed (stretchPerSpeed, capped at maxStretch).
    Landing squashes it by squashPerImpact per unit/s of impact, and above reboundAbove it bounces back up at
    `restitution` of that speed. squashK/Z: the squash spring. */
export type Phys = {
  g: number; crouchMs: number; crouch: number; launchKick: number; squashK: number; squashZ: number;
  stretchPerSpeed: number; maxStretch: number; squashPerImpact: number; restitution: number; reboundAbove: number;
  /** The most a landing can kick the squash spring, so a fall from high up squashes it hard but never flattens it. */
  squashCap?: number;
};

/** A body under gravity: y is its height above the ground, q its squash (q < 1 squashed, > 1 stretched; the mascot keeps
    its volume by drawing scaleX = 1/sqrt(q)). */
export class Body {
  y = 0; vy = 0; q: Spring; crouchUntil = 0; launch = 0;
  bounces: number[] = [];
  constructor(public p: Phys) { this.q = new Spring(1, p.squashK, p.squashZ); }
  hop(height: number, now: number) { this.crouchUntil = now + this.p.crouchMs; this.launch = Math.sqrt(2 * this.p.g * height); this.q.t = this.p.crouch; }
  drop(height: number, bounces: number[] = []) { this.y = height; this.vy = 0; this.launch = 0; this.q.t = 1; this.bounces = [...bounces]; }
  toss(height: number, bounces: number[] = []) { this.launch = 0; this.vy = Math.sqrt(2 * this.p.g * height); this.q.t = 1; this.q.v += this.p.launchKick; this.bounces = [...bounces]; }
  get airborne() { return this.y > 0 || this.vy > 0; }
  step(h: number, now: number) {
    const p = this.p;
    let impact = 0;
    if (this.launch && now >= this.crouchUntil) { this.vy = this.launch; this.launch = 0; this.q.t = 1; this.q.v += p.launchKick; }
    if (this.y > 0 || this.vy > 0) {
      this.vy -= p.g * h; this.y += this.vy * h;
      if (!this.launch) this.q.t = 1 + Math.min(p.maxStretch, Math.abs(this.vy) * p.stretchPerSpeed);
      if (this.y <= 0) {
        impact = -this.vy; this.y = 0; this.q.t = 1;
        this.q.v -= Math.min(impact * p.squashPerImpact, p.squashCap ?? Infinity);
        const next = this.bounces.shift();
        this.vy = next !== undefined ? Math.sqrt(2 * p.g * next) : impact > p.reboundAbove ? impact * p.restitution : 0;
      }
    }
    this.q.step(h);
    return impact;
  }
  snap() { this.y = 0; this.vy = 0; this.launch = 0; this.bounces = []; this.q.snap(1); }
}

/** A safe-gaze table: rows of "#" (safe) and "." from latitude LAT0 down, columns from longitude LON0 across, STEP
    degrees apart. Returns the clamp each face applies to every look(): the farthest safe gaze on the line from rest
    towards the asked-for one, pulled back 8% so a saccade's overshoot stays safe too. */
export function gazeClamp({ LON0, LAT0, STEP, ROWS }: { LON0: number; LAT0: number; STEP: number; ROWS: readonly string[] }) {
  const safe = (lon: number, lat: number) => ROWS[Math.round((LAT0 - lat) / STEP)]?.[Math.round((lon - LON0) / STEP)] === "#";
  return (lon: number, lat: number): [number, number] => {
    if (safe(lon, lat) && safe(lon * 1.08, lat * 1.08)) return [lon, lat];
    let t = 1;
    while (t > 0 && !safe(lon * t, lat * t)) t -= .02;
    t = Math.max(0, t * .92);
    return [lon * t, lat * t];
  };
}
