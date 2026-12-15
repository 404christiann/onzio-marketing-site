"use client";

import { useEffect, useRef } from "react";
import type { AssistantAudience } from "@/i18n/assistant";
import { startSaccades } from "../mascot/gaze";
import { LiveMascot } from "../mascot/live-mascot";
import { TrophyFace, type TrophyApi } from "../trophy/trophy-face";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function TrophyMascot({ thinking, idle }: { thinking: boolean; idle: boolean }) {
  const face = useRef<TrophyApi>(null);
  useEffect(() => {
    const f = face.current;
    if (!f || reduced()) return;
    if (!thinking) { f.look(0, 0, "smooth"); return idle ? startSaccades(f) : undefined; }
    f.look(12, 28, "smooth");
    f.blink({ slow: true });
    let side = 1;
    const id = window.setInterval(() => { f.rock(3 * side); side = -side; }, 1300);
    return () => clearInterval(id);
  }, [thinking, idle]);
  return <TrophyFace ref={face} />;
}

export function ChatMascot({ audience, thinking, idle = true }: { audience: AssistantAudience; thinking: boolean; idle?: boolean }) {
  return audience === "league" ? <TrophyMascot thinking={thinking} idle={idle} /> : <LiveMascot thinking={thinking} idle={idle} />;
}
