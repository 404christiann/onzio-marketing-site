"use client";

import { useEffect, useRef } from "react";
import { contactFields, isContactField } from "@/lib/contact-fields";
import { firstInvalid } from "./inquiry";
import { BALL_SHAPE, Face, type FaceApi } from "./mascot/face";
import { perform as ballDoes } from "./mascot/expressions";
import { startSaccades } from "./mascot/gaze";
import { perform as trophyDoes } from "./trophy/expressions";
import { TrophyFace, type TrophyApi } from "./trophy/trophy-face";
import c from "./contact.module.css";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where the form sits from the mascots' point of view: to their right, a little below eye level; on a phone, below them. */
const formGaze = (): [number, number] => matchMedia("(max-width: 899px)").matches ? [4, -18] : [30, -6];

/** The right-hand outline of the trophy's base in its 1254px render (x, y; the ground is y 1184): the block, then the
    wider plinth under it. The rolling ball meets the first of these points it reaches. */
const BASE: Array<[number, number]> = [[872, 945], [872, 1020], [872, 1100], [888, 1110], [898, 1120], [904, 1140], [900, 1160], [893, 1170]];
const TROPHY_BOX = 1254;

/** The roll-in, in ball boxes: where it starts (right of its spot), its rolling resistance (a constant deceleration,
    ≈ 0.8 m/s² for a real ball at this scale), and how much speed it keeps bouncing off the trophy's base. */
const ROLL = { from: 1.4, decel: 2.4, restitution: .42 };

type Step = [number, () => void];
type Did = (name: string) => void;
type Scene = { ms: number; run: (t: TrophyApi, b: FaceApi, bd: Did, td: Did) => Step[] };
const home = (f: FaceApi | TrophyApi) => f.look(0, 0, "smooth");

const SCENES: Scene[] = [
  { ms: 2400, run: (t, b, bd) => [[0, () => bd("curious")], [260, () => t.look(24, 14)], [1500, () => home(t)]] },
  { ms: 2600, run: (t, b, bd, td) => [[0, () => td("proud")], [300, () => b.look(-28, 8)], [1000, () => { b.squint(true); b.hop(22); }], [1900, () => { b.squint(false); home(b); }]] },
  { ms: 2400, run: (t, b, bd) => [[0, () => bd("excited")], [200, () => t.look(30, -8)], [640, () => t.rock(2.2)], [1400, () => t.blink()], [1900, () => home(t)]] },
  { ms: 2500, run: (t, b) => [[0, () => { b.look(-28, 2); t.look(28, 4); }], [450, () => t.blink()], [570, () => b.blink()], [800, () => { t.squint(true); b.squint(true); }], [1800, () => { t.squint(false); b.squint(false); home(t); home(b); }]] },
  { ms: 3600, run: (t, b, bd, td) => [[0, () => td("thinking")], [400, () => bd("searching")]] },
  { ms: 2300, run: (t, b, bd) => { const [lon, lat] = formGaze(); return [[0, () => { t.look(lon, lat); b.look(lon, lat); }], [300, () => bd("yes")], [520, () => t.blink({ twice: true })], [1700, () => { home(t); home(b); }]]; } },
  { ms: 2600, run: (t, b, bd, td) => [[0, () => td("wobble")], [250, () => bd("surprised")], [1400, () => b.look(-28, 4)], [2000, () => home(b)]] },
  { ms: 3600, run: (t, b, bd) => [[0, () => bd("shy")], [200, () => t.look(28, 0, "smooth")], [2700, () => home(t)]] },
  { ms: 2700, run: (t, b, bd, td) => [[0, () => td("champion")], [250, () => b.look(-26, 14)], [900, () => bd("happy")], [2100, () => home(b)]] },
];
const SLEEPY: Scene = { ms: 3400, run: (t, b, bd, td) => [[0, () => td("sleepy")], [400, () => bd("sleepy")]] };

export function ContactMascots({ formId }: { formId: string }) {
  const ref = useRef<HTMLDivElement>(null), trophy = useRef<TrophyApi>(null), ball = useRef<FaceApi>(null);

  useEffect(() => {
    const root = ref.current, form = document.getElementById(formId) as HTMLFormElement | null;
    if (!root) return;
    const reduced = reducedMotion();
    const timers: number[] = [];
    let stops: Array<() => void> = [], beats: number[] = [], cancels: Array<() => void> = [];
    let ready = false, watching = false, hovering = false, inView = false, busyUntil = 0, resume = 0, sceneTimer = 0, rollRaf = 0;
    let lastScene = -1, quiet = 0;
    const done = new Set<string>();
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const both = (fn: (f: FaceApi | TrophyApi) => void) => { if (trophy.current) fn(trophy.current); if (ball.current) fn(ball.current); };

    const stopIdle = () => { stops.forEach(stop => stop()); stops = []; };
    const idle = () => {
      stopIdle();
      if (reduced) return;
      if (trophy.current) stops.push(startSaccades(trophy.current, { every: [2800, 5200] }));
      if (ball.current) stops.push(startSaccades(ball.current, { every: [2400, 4800] }));
    };
    const lookAtForm = (mode: "saccade" | "smooth") => { const [lon, lat] = formGaze(); both(f => f.look(lon, lat, mode)); };
    const settle = () => { if (watching) lookAtForm("smooth"); else if (!hovering) idle(); };

    const act = (ms: number, steps: Step[]) => {
      stopIdle(); cancels.forEach(cancel => cancel()); cancels = []; beats.forEach(clearTimeout); beats = [];
      both(f => f.squint(false));
      busyUntil = performance.now() + ms;
      for (const [ms0, fn] of steps) beats.push(window.setTimeout(fn, ms0));
      beats.push(window.setTimeout(settle, ms));
    };
    const ballDo = (name: Parameters<typeof ballDoes>[0], b: FaceApi) => cancels.push(ballDoes(name, b));
    const trophyDo = (name: Parameters<typeof trophyDoes>[0], t: TrophyApi) => cancels.push(trophyDoes(name, t));

    const schedule = (ms = 6500 + Math.random() * 5500) => { clearTimeout(sceneTimer); sceneTimer = window.setTimeout(nextScene, ms); };
    const nextScene = () => {
      const t = trophy.current, b = ball.current;
      if (!t || !b || reduced) return;
      if (!inView || watching || hovering || performance.now() < busyUntil) { schedule(2500); return; }
      let scene = SLEEPY;
      if (quiet < 5) {
        let n: number;
        do n = Math.floor(Math.random() * SCENES.length); while (n === lastScene);
        lastScene = n; scene = SCENES[n];
      }
      quiet = scene === SLEEPY ? 0 : quiet + 1;
      act(scene.ms, scene.run(t, b, n => ballDo(n as Parameters<typeof ballDoes>[0], b), n => trophyDo(n as Parameters<typeof trophyDoes>[0], t)));
      schedule(scene.ms + 6500 + Math.random() * 5500);
    };
    const noticed = () => { quiet = 0; };

    const rollIn = (b: FaceApi, mover: HTMLElement, cup: HTMLElement, onBump: (speed: number) => void, onRest: () => void) => {
      const tr = cup.getBoundingClientRect(), br = mover.getBoundingClientRect();
      const k = tr.width / TROPHY_BOX, B = br.width, r = BALL_SHAPE.r * B;
      const cy = br.top + BALL_SHAPE.ground * B - r, cx = br.left + BALL_SHAPE.x * B;
      let touch = -Infinity;
      for (const [px, py] of BASE) { const dy = cy - (tr.top + py * k); if (Math.abs(dy) < r) touch = Math.max(touch, tr.left + px * k + Math.sqrt(r * r - dy * dy)); }
      const gap = cx - touch, bump = gap > 1 && gap < B;
      // Solved backwards so the ball comes to rest exactly on its spot: it leaves the base at the speed that rolling
      // resistance brings to zero over the gap, so it hits at that over the restitution, so it starts at what it loses on the way in.
      const a = ROLL.decel * B, x0 = ROLL.from * B, out = bump ? Math.sqrt(2 * a * gap) : 0, hit = out / ROLL.restitution;
      let x = x0, v = -Math.sqrt(hit * hit + 2 * a * (x0 + (bump ? gap : 0))), bounced = !bump, last = performance.now();
      const start = last;
      const frame = (now: number) => {
        let dt = Math.min(.05, (now - last) / 1000); last = now;
        while (dt > 0 && v !== 0) {
          const h = Math.min(.004, dt), dir = Math.sign(v); dt -= h;
          v -= dir * a * h; if (Math.sign(v) !== dir) v = 0;
          x += v * h;
          if (!bounced && x <= -gap) { x = -gap; bounced = true; onBump(-v / B); v = -v * ROLL.restitution; }
        }
        if (v === 0) x = 0;
        // Rolling without slipping: it turns by the distance over its radius (moving left, it turns anticlockwise).
        mover.style.transform = x ? `translateX(${x.toFixed(2)}px)` : "";
        mover.style.opacity = String(Math.min(1, (now - start) / 160));
        b.roll?.(x / r * 180 / Math.PI);
        if (v === 0) { b.roll?.(0); onRest(); return; }
        rollRaf = requestAnimationFrame(frame);
      };
      rollRaf = requestAnimationFrame(frame);
    };

    const intro = () => {
      const t = trophy.current, b = ball.current, mover = root.querySelector<HTMLElement>(`.${c.mover}`), cup = root.querySelector<HTMLElement>(`.${c.trophyCell}`);
      if (reduced || !t || !b || !mover || !cup) { root.setAttribute("data-played", ""); ready = true; return; }
      mover.style.opacity = "0";
      root.setAttribute("data-played", "");
      cup.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: "ease" });
      at(150, () => t.look(26, -2));
      rollIn(b, mover, cup, speed => {
        t.rock(-Math.min(6, Math.max(2, speed * 1.5)));
        t.blink(); t.look(30, -12); b.blink();
      }, () => {
        at(120, () => { b.look(-28, 2); t.look(28, 4); });
        at(480, () => { b.squint(true); b.hop(30); });
        at(620, () => { t.squint(true); t.hop(26); });
        at(1600, () => { both(f => f.squint(false)); lookAtForm("smooth"); });
        at(2700, () => { ready = true; if (!watching) idle(); schedule(); });
      });
    };

    const first = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      first.disconnect();
      intro();
    }, { threshold: .35 });
    first.observe(root);
    const seen = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }, { threshold: .1 });
    seen.observe(root);

    const fieldIsValid = (el: HTMLInputElement) => isContactField(el.name) && contactFields[el.name].isValid(el.value);
    const cheer = () => {
      const t = trophy.current, b = ball.current; if (!t || !b || reduced) return;
      const n = done.size;
      if (n === 1) act(1500, [[0, () => { b.look(-28, 4); b.squint(true); b.hop(22); t.look(28, 0); }], [300, () => t.squint(true)], [1100, () => { b.squint(false); t.squint(false); }]]);
      else if (n === 2) act(1500, [[0, () => { t.squint(true); t.hop(24); }], [150, () => ballDo("yes", b)], [1100, () => t.squint(false)]]);
      else if (n === 3) act(1700, [[0, () => { b.squint(true); b.hop(28); }], [160, () => { t.squint(true); t.hop(28); }], [1200, () => { b.squint(false); t.squint(false); }]]);
      else act(2200, [[0, () => ballDo("excited", b)], [120, () => trophyDo("proud", t)], [300, () => b.squint(true)], [1600, () => b.squint(false)]]);
    };
    const check = (el: HTMLInputElement) => {
      if (!ready) return;
      if (el.type === "radio") { if (!done.has("interest")) { done.add("interest"); cheer(); } else { ball.current?.nod(); trophy.current?.blink(); } return; }
      if (!isContactField(el.name)) return;
      if (fieldIsValid(el)) { if (!done.has(el.name)) { done.add(el.name); cheer(); } return; }
      done.delete(el.name);
      const t = trophy.current, b = ball.current;
      if (el.value.trim() && t && b) act(2400, [[0, () => ballDo("confused", b)], [300, () => t.look(...formGaze())], [900, () => t.blink()]]);
    };

    const onFocusIn = () => {
      clearTimeout(resume); noticed();
      if (!ready || watching) return;
      watching = true;
      if (performance.now() >= busyUntil) { stopIdle(); lookAtForm("saccade"); }
    };
    const onFocusOut = (event: FocusEvent) => {
      if (event.target instanceof HTMLInputElement && event.target.type !== "radio") check(event.target);
      resume = window.setTimeout(() => {
        if (form?.contains(document.activeElement)) return;
        watching = false;
        if (ready && performance.now() >= busyUntil) idle();
      }, 1400);
    };
    const onChange = (event: Event) => { if (event.target instanceof HTMLInputElement && event.target.type === "radio") check(event.target); };
    const onInput = () => { if (ready && !reduced && Math.random() < .12) (Math.random() < .5 ? ball.current : trophy.current)?.blink(); };
    const onClick = (event: MouseEvent) => {
      if (!ready || !(event.target as Element).closest("button")) return;
      const t = trophy.current, b = ball.current; if (!t || !b) return;
      noticed();
      form?.querySelectorAll<HTMLInputElement>("input:not([type=radio])").forEach(el => { if (fieldIsValid(el)) done.add(el.name); });
      if (form && !firstInvalid(form)) {
        act(2600, [
          [0, () => { b.look(-10, 6); b.squint(true); b.hop(34); }],
          [130, () => { t.look(0, 8); t.squint(true); t.hop(46, 6); }],
          [700, () => b.hop(24)],
          [1500, () => { b.look(-28, 4); t.look(28, 6); }],
          [2200, () => { b.squint(false); t.squint(false); }],
        ]);
      } else {
        act(2400, [[0, () => ballDo("confused", b)], [200, () => trophyDo("no", t)], [1500, () => { const [lon, lat] = formGaze(); t.look(lon, lat); b.look(lon, lat); }]]);
      }
    };

    const follow = (event: PointerEvent) => {
      if (!ready || reduced || performance.now() < busyUntil) return;
      for (const [f, cell] of [[trophy.current, root.querySelector(`.${c.trophyCell}`)], [ball.current, root.querySelector(`.${c.ballCell}`)]] as const) {
        if (!f || !cell) continue;
        const box = cell.getBoundingClientRect();
        const dx = (event.clientX - (box.left + box.width / 2)) / box.width, dy = (event.clientY - (box.top + box.height * .42)) / box.height;
        f.look(Math.max(-40, Math.min(40, dx * 60)), Math.max(-26, Math.min(26, -dy * 50)), "smooth");
      }
    };
    const onEnter = (event: PointerEvent) => { if (!ready) return; noticed(); hovering = true; stopIdle(); follow(event); };
    const onLeave = () => { hovering = false; if (ready && performance.now() >= busyUntil) at(600, () => { if (!hovering) settle(); }); };
    const onTap = (event: MouseEvent) => {
      const t = trophy.current, b = ball.current; if (!ready || !t || !b || performance.now() < busyUntil) return;
      const onTrophy = (event.target as Element).closest(`.${c.trophyCell}`);
      act(1800, onTrophy
        ? [[0, () => trophyDo("champion", t)], [300, () => b.look(-26, 14)]]
        : [[0, () => ballDo("happy", b)], [200, () => t.look(28, 0)], [1300, () => home(t)]]);
    };

    form?.addEventListener("focusin", onFocusIn);
    form?.addEventListener("focusout", onFocusOut);
    form?.addEventListener("change", onChange);
    form?.addEventListener("input", onInput);
    form?.addEventListener("click", onClick);
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointermove", follow);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("click", onTap);

    return () => {
      first.disconnect(); seen.disconnect(); stopIdle(); cancelAnimationFrame(rollRaf);
      [resume, sceneTimer, ...timers, ...beats].forEach(clearTimeout); cancels.forEach(cancel => cancel());
      form?.removeEventListener("focusin", onFocusIn);
      form?.removeEventListener("focusout", onFocusOut);
      form?.removeEventListener("change", onChange);
      form?.removeEventListener("input", onInput);
      form?.removeEventListener("click", onClick);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointermove", follow);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("click", onTap);
    };
  }, [formId]);

  return (
    <div ref={ref} className={c.stage} aria-hidden="true">
      <span className={c.trophyCell}><TrophyFace ref={trophy} /></span>
      <span className={c.ballCell}><span className={c.mover}><Face ref={ball} /></span></span>
    </div>
  );
}
