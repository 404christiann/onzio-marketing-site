"use client";

import { forwardRef, useEffect, useId, useImperativeHandle, useRef, type CSSProperties } from "react";
import body from "../assets/trophy-body.webp";
import contactShadow from "../assets/trophy-shadow-contact.webp";
import ambientShadow from "../assets/trophy-shadow-ambient.webp";
import { Body, Spring, blinkCurve, rad, type Phys } from "../mascot/engine";
import { GAZE, type FaceApi, type GazeMode } from "../mascot/face";
import t from "./trophy-face.module.css";
import { clampGaze } from "./safe-gaze";

const BOX = 1254;

/** The cup, a surface of revolution about x = AX: its radius at height y is R(y) (fitted to the render's silhouette).
    The eyes are decals on it. At rest they are 60 × 136 pills centred at (557.0, 385.2) and (695.5, 385.2), fitted to
    the render's eyes pixel by pixel (IoU .985 and .981). They sit at ±TH degrees around the cup. (Pixel i of the render
    spans i to i + 1 here, so the fit's pixel-centre coordinates are shifted by half a pixel.) */
const CUP = { AX: 626.72, CY: 385.723, RV: 280, TH: 13.7703, WT: 61.8248, HT: 138.5878, LEAN0: 2.5364, RC: [-.000663087, -.186097, 290.98141] };
const R = (y: number) => { const d = y - CUP.CY; return CUP.RC[0] * d * d + CUP.RC[1] * d + CUP.RC[2]; };
const dR = (y: number) => 2 * CUP.RC[0] * (y - CUP.CY) + CUP.RC[1];
/** The eyes' ink: the render's own soft vertical gradient, lighter at the top, and a slight darkening towards the sides
    (black at these opacities across the eye). */
const INK: Array<[number, string]> = [[0, "#333333"], [.25, "#303030"], [.5, "#2a2a2a"], [.75, "#212121"], [1, "#181818"]];
const SIDES: Array<[number, number]> = [[0, .14], [.2, .04], [.5, 0], [.8, .04], [1, .14]];
const CUP_CLIP = (() => {
  const ys = Array.from({ length: 23 }, (_, i) => 160 + i * 20);
  const right = ys.map(y => `${(CUP.AX + R(y)).toFixed(1)} ${y}`), left = ys.reverse().map(y => `${(CUP.AX - R(y)).toFixed(1)} ${y}`);
  return `M${right.join("L")}L${left.join("L")}Z`;
})();

function project(i: number, lon: number, lat: number) {
  const th = rad((i ? CUP.TH : -CUP.TH) + lon), y = CUP.CY - CUP.RV * Math.sin(rad(lat));
  const x = CUP.AX + R(y) * Math.sin(th), slope = dR(y);
  const w = CUP.WT * Math.cos(th), h = CUP.HT / Math.sqrt(1 + (slope * Math.cos(th)) ** 2);
  const lean = -Math.atan(slope * Math.sin(th)) * 180 / Math.PI - (i ? CUP.LEAN0 : -CUP.LEAN0);
  return { x, y, w, h, lean, facing: Math.cos(th) };
}

/** The body's physics in render units and seconds. Heavier than the ball: a happy hop (157 units, the ball's 34 scaled
    to the trophy's height) is up and down in ~0.36s, the crouch is shallower, and it lands with a firmer squash. */
const PHYS: Phys = {
  g: 9700, crouchMs: 120, crouch: .93, launchKick: 1.2, squashK: 700, squashZ: .45,
  stretchPerSpeed: .00003, maxStretch: .05, squashPerImpact: .00315, restitution: .18, reboundAbove: 1080,
};
/** Hop heights are given in the ball's units (34 is a happy hop) and scaled by the ratio of the bodies' heights. */
const HOP_SCALE = 1130 / 245;
const CONTACT = { x: 626.5, y: 1184 }, CORNER = 252;
/** Rocking on the base, like a real rigid block: gravity's torque about the corner it stands on is near constant, so
    each rock is quicker than the last as it settles; every switch of corner loses energy (restitution e). rad, s. */
const ROCK = { torque: 10, e: .6, damp: .8, settle: .15, slap: .0005 };
const CONTACT_GONE = 40, AMBIENT_HALF = 260;

export type TrophyApi = Omit<FaceApi, "hop"> & {
  hop: (height: number, spin?: number) => void;
  rock: (deg: number) => void;
  puff: (on: boolean) => void;
};

type EyeSprings = { lidTop: Spring; smile: Spring };

export const TrophyFace = forwardRef<TrophyApi, { size?: number; className?: string; style?: CSSProperties }>(function TrophyFace({ size, className, style }, ref) {
  const id = useId().replace(/:/g, "");
  const faceRef = useRef<HTMLSpanElement>(null), svg = useRef<SVGSVGElement>(null), bodyRef = useRef<HTMLSpanElement>(null);
  const contactRef = useRef<HTMLImageElement>(null), ambientRef = useRef<HTMLImageElement>(null);
  const state = useRef<{
    eyes: EyeSprings[]; gLon: Spring; gLat: Spring; body: Body; shade: Spring;
    phi: number; omega: number; spin: number; wasAirborne: boolean;
    blinkAt: number; blinkTwice: boolean; blinkSlow: boolean; pending: { lon: number; lat: number } | null;
  } | null>(null);

  if (state.current == null) {
    state.current = {
      eyes: [0, 1].map(() => ({ lidTop: new Spring(0, 520, .74), smile: new Spring(0, 420, .62) })),
      gLon: new Spring(0, GAZE.saccade.k, GAZE.saccade.z), gLat: new Spring(0, GAZE.saccade.k, GAZE.saccade.z),
      body: new Body(PHYS), shade: new Spring(1, 90, 1),
      phi: 0, omega: 0, spin: 0, wasAirborne: false,
      blinkAt: -1, blinkTwice: false, blinkSlow: false, pending: null,
    };
  }

  useImperativeHandle(ref, () => ({
    squint(on) { state.current!.eyes.forEach(e => { e.smile.t = on ? 1 : 0; }); },
    look(lon0, lat0, mode: GazeMode = "saccade") {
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
    hop(height: number, spin: number = 0) { const s = state.current!; s.spin = rad(spin); s.body.hop(height * HOP_SCALE, performance.now()); },
    rock(deg) {
      // Enough angular speed to tip about `deg` against gravity's torque: w = sqrt(2 a phi).
      const s = state.current!, a = Math.abs(rad(deg));
      s.omega += Math.sign(deg) * Math.sqrt(2 * ROCK.torque * a);
    },
    puff(on) { const b = state.current!.body; if (!b.airborne) b.q.t = on ? 1.035 : 1; },
    nod() { state.current!.body.q.v -= 2.4; },
    ground(presence) { state.current!.shade.t = presence; },
    gaze() { const s = state.current!; return { lon: s.gLon.x, lat: s.gLat.x }; },
  }), []);

  useEffect(() => {
    const root = svg.current, bodyEl = bodyRef.current, contact = contactRef.current, ambient = ambientRef.current, face = faceRef.current;
    if (!root || !bodyEl || !contact || !ambient || !face) return;
    let box = size ?? face.clientWidth;
    const ro = new ResizeObserver(([e]) => { box = size ?? e.contentRect.width; });
    if (size === undefined) ro.observe(face);
    const s = state.current!;
    const parts = [0, 1].map(i => ({
      g: root.querySelector<SVGGElement>(`[data-eye="${i}"]`)!,
      clip: root.querySelector<SVGPathElement>(`[data-clip="${i}"]`)!,
      rects: [`[data-body="${i}"]`, `[data-sides="${i}"]`].map(q => root.querySelector<SVGRectElement>(q)!),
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
      const blink = blinkAmount(now), px = box / BOX, q = s.body.q.x, y = s.body.y, phi = s.phi;
      // Squash about the contact point, then rotate about the corner it stands on, then lift: one matrix.
      const sx = 1 / Math.sqrt(q), sy = q, c = Math.cos(phi), sn = Math.sin(phi);
      const P = { x: CONTACT.x + Math.sign(phi) * CORNER, y: CONTACT.y };
      const ox = CONTACT.x - sx * CONTACT.x, oy = CONTACT.y - sy * CONTACT.y;
      const e = c * ox - sn * oy + P.x - (c * P.x - sn * P.y), f = sn * ox + c * oy + P.y - (sn * P.x + c * P.y) - y;
      bodyEl.style.transform = y > .05 || Math.abs(q - 1) > .0005 || Math.abs(phi) > .0002
        ? `matrix(${(c * sx).toFixed(5)}, ${(sn * sx).toFixed(5)}, ${(-sn * sy).toFixed(5)}, ${(c * sy).toFixed(5)}, ${(e * px).toFixed(2)}, ${(f * px).toFixed(2)})` : "";
      const spread = 1 + Math.max(0, 1 - q) * .9, presence = Math.max(0, Math.min(1, s.shade.x));
      const tip = Math.min(.55, Math.abs(phi) * 5), lean = Math.sign(phi) * CORNER * tip * px;
      contact.style.transform = `translateX(${lean.toFixed(2)}px) scale(${(spread * (1 - tip) / (1 + y / 400)).toFixed(4)}, ${(1 / (1 + y / 400)).toFixed(4)})`;
      contact.style.opacity = (presence / (1 + (y / (CONTACT_GONE * .5)) ** 2)).toFixed(3);
      const lift = y / AMBIENT_HALF;
      ambient.style.transform = `scale(${(spread / (1 + lift * .6)).toFixed(4)}, ${(1 / (1 + lift * .6)).toFixed(4)})`;
      ambient.style.opacity = (presence / (1 + lift * 1.2)).toFixed(3);

      const speed = Math.hypot(s.gLon.v, s.gLat.v), stretch = 1 + Math.min(.07, speed / 6000), dir = Math.atan2(-s.gLat.v, s.gLon.v) * 180 / Math.PI;
      s.eyes.forEach((sp, i) => {
        const p = parts[i], { x, y: ey, w: W, h: H, lean: tilt, facing } = project(i, s.gLon.x, s.gLat.x);
        p.g.style.display = facing > .03 ? "" : "none";
        if (facing <= .03) return;
        p.g.setAttribute("transform", `translate(${x.toFixed(2)} ${ey.toFixed(2)}) rotate(${dir.toFixed(1)}) scale(${stretch.toFixed(3)} ${(1 / stretch).toFixed(3)}) rotate(${(-dir).toFixed(1)}) rotate(${tilt.toFixed(2)})`);
        for (const r of p.rects) {
          r.setAttribute("x", (-W / 2).toFixed(2)); r.setAttribute("y", (-H / 2).toFixed(2));
          r.setAttribute("width", W.toFixed(2)); r.setAttribute("height", H.toFixed(2)); r.setAttribute("rx", (W / 2).toFixed(2));
        }
        const smile = Math.max(0, sp.smile.x), X = W / 2 + 6;
        const top = Math.max(sp.lidTop.x, blink * .93);
        const y0 = (-H / 2 - 2) * (1 - top) + (H / 2) * top;
        const yEdge = H / 2 + 2 - blink * .02 * H - smile * .4 * H, yMid = H / 2 + 2 - blink * .02 * H - smile * .66 * H;
        p.clip.setAttribute("d", `M${-X} ${y0.toFixed(2)}L${X} ${y0.toFixed(2)}L${X} ${yEdge.toFixed(2)}Q0 ${(2 * yMid - yEdge).toFixed(2)} ${-X} ${yEdge.toFixed(2)}Z`);
      });
    };

    const physics = (h: number, now: number) => {
      const b = s.body;
      const impact = b.step(h, now);
      if (b.airborne && !s.wasAirborne && s.spin) {
        // Take-off with a spin: turn by `spin` over the flight (2 v / g), so it comes down on a corner.
        s.omega += s.spin / Math.max(.05, 2 * b.vy / PHYS.g); s.spin = 0;
      }
      s.wasAirborne = b.airborne;
      // Landing on a corner (even one it bounces off): the ground pushes up at that corner, off to one side of the
      // centre of mass, which slaps the trophy back towards level and a little over onto the other corner, harder the
      // harder it lands.
      if (impact && Math.abs(s.phi) > .005) s.omega = s.omega * .5 - Math.sign(s.phi) * impact * ROCK.slap;
      // Rocking: in the air nothing turns it; on the ground gravity pulls it back over the corner it stands on.
      if (!b.airborne) {
        if (Math.abs(s.phi) > 1e-5 || Math.abs(s.omega) > 1e-4) {
          const before = s.phi;
          s.omega += (-Math.sign(s.phi || s.omega) * ROCK.torque - ROCK.damp * s.omega) * h;
          s.phi += s.omega * h;
          // Crossing level: it lands on the other corner, and that knock costs energy.
          if (before !== 0 && Math.sign(s.phi) !== Math.sign(before)) { s.omega *= ROCK.e; if (Math.abs(s.omega) < ROCK.settle) { s.phi = 0; s.omega = 0; } }
        }
      } else s.phi += s.omega * h;
      s.gLon.step(h); s.gLat.step(h); s.shade.step(h);
      s.eyes.forEach(e => { e.lidTop.step(h); e.smile.step(h); });
    };
    const tick = (now: number) => {
      let dt = Math.min(.05, (now - last) / 1000); last = now;
      while (dt > 0) { const h = Math.min(.004, dt); dt -= h; physics(h, now); }
      draw(now);
      raf = requestAnimationFrame(tick);
    };
    if (reduced) {
      // Reduced motion: every spring jumps to its target and the body stays put, drawn once a frame so changes show.
      const still = (now: number) => {
        s.eyes.forEach(e => { e.lidTop.snap(e.lidTop.t); e.smile.snap(e.smile.t); });
        s.gLon.snap(s.gLon.t); s.gLat.snap(s.gLat.t);
        if (s.pending) { s.gLon.snap(s.pending.lon); s.gLat.snap(s.pending.lat); s.pending = null; }
        s.blinkAt = -1; s.shade.snap(s.shade.t); s.body.snap(); s.phi = s.omega = s.spin = 0;
        draw(now); raf = requestAnimationFrame(still);
      };
      raf = requestAnimationFrame(still);
    } else raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [size]);

  return (
    <span ref={faceRef} className={`${t.face} ${className ?? ""}`} style={{ ...style, width: size ?? "100%", height: size ?? "100%" }} aria-hidden="true">
      {/* eslint-disable @next/next/no-img-element -- fixed layers under the vector eyes; next/image would re-encode them */}
      <img ref={ambientRef} className={`${t.layer} ${t.ambient}`} src={ambientShadow.src} alt="" width={627} height={627} draggable={false} />
      <img ref={contactRef} className={`${t.layer} ${t.contact}`} src={contactShadow.src} alt="" width={627} height={627} draggable={false} />
      <span ref={bodyRef} className={`${t.layer} ${t.body}`}>
        <img className={t.layer} src={body.src} alt="" width={BOX} height={BOX} draggable={false} />
        {/* eslint-enable @next/next/no-img-element */}
        <svg ref={svg} className={t.layer} viewBox={`0 0 ${BOX} ${BOX}`}>
          <defs>
            <clipPath id={`${id}-cup`}><path d={CUP_CLIP} /></clipPath>
            <linearGradient id={`${id}-ink`} x1="0" y1="0" x2="0" y2="1">
              {INK.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
            </linearGradient>
            <linearGradient id={`${id}-sides`} x1="0" y1="0" x2="1" y2="0">
              {SIDES.map(([o, a]) => <stop key={o} offset={o} stopColor="#000" stopOpacity={a} />)}
            </linearGradient>
          </defs>
          <g clipPath={`url(#${id}-cup)`}>
            {[0, 1].map(i => (
              <g key={i} data-eye={i}>
                <clipPath id={`${id}-lid${i}`}><path data-clip={i} /></clipPath>
                <g clipPath={`url(#${id}-lid${i})`}>
                  <rect data-body={i} fill={`url(#${id}-ink)`} />
                  <rect data-sides={i} fill={`url(#${id}-sides)`} />
                </g>
              </g>
            ))}
          </g>
        </svg>
      </span>
    </span>
  );
});
