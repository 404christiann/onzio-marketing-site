"use client";

import { forwardRef, useEffect, useId, useImperativeHandle, useRef, type CSSProperties } from "react";
import ball from "../assets/mascot-ball-only.webp";
import groundShadow from "../assets/mascot-ground-shadow.webp";
import f from "./face.module.css";
import { clampGaze } from "./safe-gaze";
import { Body, Spring, blinkCurve, rad, type Phys } from "./engine";

const BALL = { x: 185.96, y: 183.2, r: 122.6 };
/** Where the ball's centre sits from the body's transform origin (49.87%, 311 of 372: its contact point). */
const CENTRE_X = BALL.x - 372 * .4987, CENTRE_UP = 311 - BALL.y;
/** The ball in its box, as shares of the box: centre x, radius, and its contact point's height (the ground line). A
    caller rolling it a distance d turns it d / (r × box) radians. */
export const BALL_SHAPE = { x: BALL.x / 372, r: BALL.r / 372, ground: 311 / 372 };

/** One eye. Its shape, size and lean are the render's and never change: lon/lat place it on the sphere (degrees), w/h
    are its size as a share of the radius, tilt its lean. Only motion acts on it: the lid of a blink (lidTop, lidTilt,
    lidBot) and the happy squint (arch, 0–1: the lower lid rises in an arch, as on the trophy). */
export type Eye = { lon: number; lat: number; w: number; h: number; tilt: number; lidTop: number; lidTilt: number; lidBot: number; arch: number };
const KEYS = ["lon", "lat", "w", "h", "tilt", "lidTop", "lidTilt", "lidBot", "arch"] as const;

/** Rest, fitted to the render's own eyes pixel by pixel (IoU .97 and .95): the left a 31 × 70 pill at (180.3, 165.7),
    the right 25 × 64 at (243.1, 148.1), both leaning 24deg. Placed back on the sphere so the projection redraws them
    exactly: the right eye's narrower width is the sphere's foreshortening. */
const REST: [Eye, Eye] = [
  { lon: -2.68, lat: 8.64, w: .2535, h: .5743, tilt: -24, lidTop: 0, lidTilt: 0, lidBot: 0, arch: 0 },
  { lon: 29.26, lat: 17.54, w: .2337, h: .5346, tilt: -24, lidTop: 0, lidTilt: 0, lidBot: 0, arch: 0 },
];

/** The body's physics, in the render's 372px units and seconds. Tuned so a 34-unit hop is up and down in ~0.32s. */
const PHYS: Phys = {
  g: 2600, crouchMs: 110, crouch: .91, launchKick: 1.4, squashK: 620, squashZ: .42,
  stretchPerSpeed: .00016, maxStretch: .06, squashPerImpact: .017, restitution: .22, reboundAbove: 260,
  // A happy hop lands with a kick of ~7; a drop from a line above would be ~20 and flatten it. A real ball barely dents.
  squashCap: 9,
};
const SHADOW_HALF_AT = 60;

/** Gaze springs. saccade: a fast dart with a hair of overshoot, like a real eye. smooth: an easy drift. */

export const GAZE = { saccade: { k: 1300, z: .62 }, smooth: { k: 120, z: .9 }, roll: { k: 260, z: .82 } } as const;
export type GazeMode = keyof typeof GAZE | "blink" | "instant";

export type FaceApi = {
  look: (lon: number, lat: number, mode?: GazeMode) => void;
  blink: (opts?: { twice?: boolean; slow?: boolean; open?: boolean }) => void;
  squint: (on: boolean) => void;
  hop: (height: number) => void;
  nod: () => void;
  ground: (presence: number) => void;
  roll?: (deg: number) => void;
  drop?: (height: number, bounces?: number[]) => void;
  toss?: (height: number, bounces?: number[]) => void;
  gaze: () => { lon: number; lat: number };
};


export const Face = forwardRef<FaceApi, { size?: number; className?: string; style?: CSSProperties }>(function Face({ size, className, style }, ref) {
  const id = useId().replace(/:/g, "");
  const faceRef = useRef<HTMLSpanElement>(null), svg = useRef<SVGSVGElement>(null), bodyRef = useRef<HTMLSpanElement>(null), shadeRef = useRef<HTMLImageElement>(null);
  const state = useRef<{
    eyes: Record<(typeof KEYS)[number], Spring>[];
    gLon: Spring; gLat: Spring;
    body: Body; shade: Spring;
    blinkAt: number; blinkTwice: boolean; blinkSlow: boolean; pending: { lon: number; lat: number } | null;
    roll: number;
  } | null>(null);

  if (!state.current) {
    state.current = {
      eyes: REST.map(e => Object.fromEntries(KEYS.map(k => [k, k === "arch" ? new Spring(e[k], 420, .62) : new Spring(e[k], k === "lon" || k === "lat" ? 380 : 520, .74)])) as Record<(typeof KEYS)[number], Spring>),
      gLon: new Spring(0, GAZE.saccade.k, GAZE.saccade.z), gLat: new Spring(0, GAZE.saccade.k, GAZE.saccade.z),
      body: new Body(PHYS), shade: new Spring(1, 90, 1),
      blinkAt: -1, blinkTwice: false, blinkSlow: false, pending: null, roll: 0,
    };
  }

  useImperativeHandle(ref, () => ({
    squint(on) { state.current!.eyes.forEach(sp => { sp.arch.t = on ? 1 : 0; }); },
    look(lon0, lat0, mode = "saccade") {
      const [lon, lat] = clampGaze(lon0, lat0);
      const s = state.current!;
      if (mode === "instant") { s.gLon.snap(lon); s.gLat.snap(lat); return; }
      if (mode === "blink") { s.pending = { lon, lat }; s.blinkAt = performance.now(); s.blinkTwice = false; s.blinkSlow = false; return; }
      const { k, z } = GAZE[mode];
      for (const g of [s.gLon, s.gLat]) { g.k = k; g.z = z; }
      s.gLon.t = lon; s.gLat.t = lat;
    },
    blink({ twice = false, slow = false, open = false } = {}) {
      const s = state.current!; s.blinkTwice = twice; s.blinkSlow = slow;
      s.blinkAt = performance.now() - (open ? (slow ? 420 : 105) : 0);
    },
    hop(height) { state.current!.body.hop(height, performance.now()); },
    drop(height, bounces) { state.current!.body.drop(height, bounces); },
    toss(height, bounces) { state.current!.body.toss(height, bounces); },
    nod() { state.current!.body.q.v -= 2.4; },
    ground(presence) { state.current!.shade.t = presence; },
    roll(deg) { state.current!.roll = deg; },
    gaze() { const s = state.current!; return { lon: s.gLon.x, lat: s.gLat.x }; },
  }), []);

  useEffect(() => {
    const root = svg.current, body = bodyRef.current, shade = shadeRef.current, face = faceRef.current;
    if (!root || !body || !shade || !face) return;
    let box = size ?? face.clientWidth;
    const ro = new ResizeObserver(([e]) => { box = size ?? e.contentRect.width; });
    if (size === undefined) ro.observe(face);
    const s = state.current!;
    const parts = [0, 1].map(i => ({
      g: root.querySelector<SVGGElement>(`[data-eye="${i}"]`)!,
      clip: root.querySelector<SVGPathElement>(`[data-clip="${i}"]`)!,
      body: root.querySelector<SVGRectElement>(`[data-body="${i}"]`)!,
    }));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = performance.now();

    const blinkAmount = (now: number) => {
      if (s.blinkAt < 0) return 0;
      const a = blinkCurve(now - s.blinkAt, s.blinkSlow, s.blinkTwice);
      if (a < 0) { s.blinkAt = -1; return 0; }
      if (a > .92 && s.pending) { s.gLon.snap(s.pending.lon); s.gLat.snap(s.pending.lat); s.pending = null; }
      return a;
    };

    const draw = (now: number) => {
      const blink = blinkAmount(now), px = box / 372, q = s.body.q.x, y = s.body.y;
      // The body squashes about its contact point; a roll turns it about the ball's centre first (CENTRE_X, CENTRE_UP from
      // its contact point), so the squash stays upright while the panels and eyes turn.
      const turn = Math.abs(s.roll) > .01 ? ` translate(${(CENTRE_X * px).toFixed(2)}px, ${(-CENTRE_UP * px).toFixed(2)}px) rotate(${s.roll.toFixed(2)}deg) translate(${(-CENTRE_X * px).toFixed(2)}px, ${(CENTRE_UP * px).toFixed(2)}px)` : "";
      body.style.transform = y > .01 || Math.abs(q - 1) > .001 || turn ? `translateY(${(-y * px).toFixed(2)}px) scale(${(1 / Math.sqrt(q)).toFixed(4)}, ${q.toFixed(4)})${turn}` : "";
      const lift = y / SHADOW_HALF_AT, spread = 1 + Math.max(0, 1 - q) * .9;
      shade.style.transform = `scale(${(spread / (1 + lift * .7)).toFixed(4)}, ${(1 / (1 + lift * .7)).toFixed(4)})`;
      shade.style.opacity = (Math.max(0, Math.min(1, s.shade.x)) / (1 + lift * 1.4)).toFixed(3);
      const speed = Math.hypot(s.gLon.v, s.gLat.v), stretch = 1 + Math.min(.07, speed / 6000), dir = Math.atan2(-s.gLat.v, s.gLon.v) * 180 / Math.PI;
      s.eyes.forEach((sp, i) => {
        const e = Object.fromEntries(KEYS.map(k => [k, sp[k].x])) as Eye, p = parts[i];
        const lon = rad(e.lon + s.gLon.x), lat = rad(e.lat + s.gLat.x), facing = Math.cos(lon);
        p.g.style.display = facing > .03 ? "" : "none";
        if (facing <= .03) return;
        const x = BALL.x + BALL.r * Math.sin(lon) * Math.cos(lat), y = BALL.y - BALL.r * Math.sin(lat) * .95;
        const W = Math.max(0, e.w * BALL.r * facing), H = e.h * BALL.r * Math.sqrt(Math.max(.1, Math.cos(lat)));
        p.g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${dir.toFixed(1)}) scale(${stretch.toFixed(3)} ${(1 / stretch).toFixed(3)}) rotate(${(-dir).toFixed(1)}) rotate(${e.tilt.toFixed(2)})`);
        p.body.setAttribute("x", (-W / 2).toFixed(2)); p.body.setAttribute("y", (-H / 2).toFixed(2));
        p.body.setAttribute("width", W.toFixed(2)); p.body.setAttribute("height", H.toFixed(2)); p.body.setAttribute("rx", (Math.min(W, H) / 2).toFixed(2));
        const smile = Math.max(0, e.arch), top = Math.max(e.lidTop, blink * .93), m = Math.tan(rad(e.lidTilt)), X = W + 4, Xa = W / 2 + 6;
        const y0 = (-H / 2 - Math.abs(m) * X - 2) * (1 - top) + (H / 2) * top, yb = H / 2 + 2 - (e.lidBot + blink * .02) * H;
        const yEdge = yb - smile * .4 * H, yCtl = yb - smile * .92 * H;
        p.clip.setAttribute("d", `M${-X} ${(y0 - m * X).toFixed(2)}L${X} ${(y0 + m * X).toFixed(2)}L${X} ${yEdge.toFixed(2)}L${Xa.toFixed(2)} ${yEdge.toFixed(2)}Q0 ${yCtl.toFixed(2)} ${(-Xa).toFixed(2)} ${yEdge.toFixed(2)}L${-X} ${yEdge.toFixed(2)}Z`);
      });
    };

    const physics = (h: number, now: number) => { s.body.step(h, now); s.shade.step(h); };
    const tick = (now: number) => {
      let dt = Math.min(.05, (now - last) / 1000); last = now;
      // Small fixed steps keep the stiff saccade spring stable.
      while (dt > 0) { const h = Math.min(.004, dt); dt -= h; s.eyes.forEach(sp => KEYS.forEach(k => sp[k].step(h))); s.gLon.step(h); s.gLat.step(h); physics(h, now); }
      draw(now);
      raf = requestAnimationFrame(tick);
    };
    if (reduced) {
      // Reduced motion: every spring jumps to its target, drawn once a frame, so changes still show at once.
      const still = (now: number) => { s.eyes.forEach(sp => KEYS.forEach(k => sp[k].snap(sp[k].t))); s.gLon.snap(s.gLon.t); s.gLat.snap(s.gLat.t); if (s.pending) { s.gLon.snap(s.pending.lon); s.gLat.snap(s.pending.lat); s.pending = null; } s.blinkAt = -1; s.shade.snap(s.shade.t); draw(now); raf = requestAnimationFrame(still); };
      raf = requestAnimationFrame(still);
    } else raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [size]);

  return (
    <span ref={faceRef} className={`${f.face} ${className ?? ""}`} style={{ ...style, width: size ?? "100%", height: size ?? "100%" }} aria-hidden="true">
      {/* eslint-disable @next/next/no-img-element -- fixed-size layers under the vector eyes; next/image would re-encode them */}
      <img ref={shadeRef} className={`${f.layer} ${f.shadow}`} src={groundShadow.src} alt="" width={372} height={372} draggable={false} />
      <span ref={bodyRef} className={`${f.layer} ${f.body}`}>
      <img className={f.layer} src={ball.src} alt="" width={372} height={372} draggable={false} />
      {/* eslint-enable @next/next/no-img-element */}
      <svg ref={svg} className={f.layer} viewBox="0 0 372 372">
        <defs>
          <clipPath id={`${id}-ball`}><circle cx={BALL.x} cy={BALL.y} r={BALL.r} /></clipPath>
        </defs>
        <g clipPath={`url(#${id}-ball)`}>
          {[0, 1].map(i => (
            <g key={i} data-eye={i}>
              <clipPath id={`${id}-lid${i}`}><path data-clip={i} clipRule="evenodd" /></clipPath>
              <rect data-body={i} fill="#1b1b1b" clipPath={`url(#${id}-lid${i})`} />
            </g>
          ))}
        </g>
      </svg>
      </span>
    </span>
  );
});
