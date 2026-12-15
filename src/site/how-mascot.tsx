"use client";

import { useEffect, useRef } from "react";
import { Face, type FaceApi } from "./mascot/face";
import { startSaccades } from "./mascot/gaze";

export function HowMascot({ className }: { className?: string }) {
  const face = useRef<FaceApi>(null);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = box.current, f = face.current;
    if (!el || !f) return;
    let stop: (() => void) | null = null, noticed = false, timer = 0;
    const io = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (entry.isIntersecting) {
        if (!noticed && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          noticed = true;
          timer = window.setTimeout(() => { f.blink(); f.look(18, -14, "saccade"); timer = window.setTimeout(() => { stop = startSaccades(f, { every: [2600, 5200] }); }, 1600); }, 500);
        } else if (!stop) stop = startSaccades(f, { every: [2600, 5200] });
      } else { stop?.(); stop = null; }
    }, { threshold: .4 });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(timer); stop?.(); };
  }, []);

  return <span ref={box} className={className}><Face ref={face} /></span>;
}
