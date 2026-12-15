"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Face, type FaceApi } from "./face";
import { startSaccades } from "./gaze";
import m from "./live-mascot.module.css";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const easeInOut = (k: number) => .5 - .5 * Math.cos(Math.PI * clamp(k, 0, 1));
const smooth = (k: number) => { const x = clamp(k, 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: string, b: string, k: number) => { const h = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const A = h(a), B = h(b); return `rgb(${A.map((x, i) => Math.round(lerp(x, B[i], k))).join(",")})`; };

const SOFT = ["#dcf3e1", "#bfe6c9"], HARD = ["#46cc62", "#087a41"];
const T = { look: 400, shrink: 800, fade: 450, grow: 900, cycle: 950, lag: .75 };

type LiveMascotApi = FaceApi;

export const LiveMascot = forwardRef<LiveMascotApi, { thinking: boolean; idle?: boolean; className?: string }>(function LiveMascot({ thinking, idle = true, className }, ref) {
  const face = useRef<FaceApi>(null), body = useRef<HTMLSpanElement>(null), box = useRef<HTMLSpanElement>(null), side = useRef<(HTMLSpanElement | null)[]>([]);
  const want = useRef(thinking);
  useImperativeHandle(ref, () => face.current!, []);
  useEffect(() => { want.current = thinking; }, [thinking]);

  useEffect(() => {
    const f = face.current;
    if (!f || thinking || !idle) return;
    return startSaccades(f, { every: [2600, 5200] });
  }, [thinking, idle]);

  useEffect(() => {
    const f = face.current, b = body.current, el = box.current;
    if (!f || !b || !el || reduced()) return;
    let raf = 0, phase: "rest" | "look" | "shrink" | "wave" | "fade" | "grow" = "rest", since = performance.now(), waveAt = 0, k = 0, out = 0, env = 0;
    const go = (p: typeof phase, now: number) => { phase = p; since = now; };
    const tick = (now: number) => {
      const size = el.clientWidth, rBall = .3296 * size, rDot = .095 * size, small = rDot / rBall, gap = rDot * 2.7, amp = rDot * .55;
      const cx = .4999 * size, cy = .4925 * size, w = Math.PI * 2 / T.cycle, t = now - since;
      if (phase === "rest" && want.current) { go("look", now); f.look(0, -30, "smooth"); f.blink({ slow: true }); f.ground(0); }
      else if (phase === "look" && t > T.look) go("shrink", now);
      else if (phase === "shrink") { const u = t / T.shrink; k = easeInOut(u); out = easeInOut((u - .25) / .75); if (u >= 1) { go("wave", now); waveAt = now; } }
      else if (phase === "wave") { env = smooth((now - waveAt) / T.fade); if (!want.current) go("fade", now); }
      else if (phase === "fade") { env = 1 - smooth(t / T.fade); if (t >= T.fade) { go("grow", now); f.look(0, 0, "instant"); f.blink({ slow: true, open: true }); f.ground(1); } }
      else if (phase === "grow") { const u = t / T.grow; k = 1 - easeInOut(u); out = 1 - easeInOut(u / .7); if (u >= 1) { k = 0; out = 0; go("rest", now); } }
      const tw = now - waveAt, wave = (i: number) => Math.sin(w * tw - i * T.lag);
      const y = (i: number) => -amp * env * wave(i), level = (i: number) => env * (.5 + .5 * wave(i));
      if (phase === "wave" || phase === "fade") f.look(-20 * env * Math.cos(w * tw - T.lag), -6, "smooth");
      b.style.transform = k > .0005 || env > .001 ? `translate(0, ${y(1).toFixed(2)}px) scale(${lerp(1, small, k).toFixed(4)})` : "";
      side.current.forEach((d, n) => {
        if (!d) return;
        const i = n ? 2 : 0, x = cx + (i - 1) * gap * out, l = level(i);
        d.style.width = d.style.height = `${(rDot * 2).toFixed(2)}px`;
        d.style.transform = `translate(${(x - rDot).toFixed(2)}px, ${(cy + y(i) - rDot).toFixed(2)}px) scale(${smooth(out * 1.3).toFixed(3)})`;
        d.style.background = `linear-gradient(135deg, ${mix(SOFT[0], HARD[0], l)}, ${mix(SOFT[1], HARD[1], l)})`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <span ref={box} className={`${m.box} ${className ?? ""}`} aria-hidden="true">
      {[0, 1].map(n => <span key={n} ref={d => { side.current[n] = d; }} className={m.dot} />)}
      <span ref={body} className={m.body}><Face ref={face} /></span>
    </span>
  );
});
