"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AssistantAudience } from "@/i18n/assistant";
import { useLocale } from "../locale-context";
import { chatDictionaryFor } from "./script";
import s from "./chat.module.css";

const FLOOR = 0.78;
// The .layer opacity transition in chat.module.css, plus a frame of margin.
const FADE_MS = 300;

const ChatStage = dynamic(() => import("./chat-stage").then(module => module.ChatStage), { ssr: false, loading: () => <div className={s.panelGhost} /> });

export function ChatSlot({ noteClassName, note }: { noteClassName?: string; note: string }) {
  const [swap, setSwap] = useState<{ base: AssistantAudience; top: AssistantAudience | null; topIn: boolean }>({ base: "team", top: null, topIn: false });
  const audience = swap.top && swap.topIn ? swap.top : swap.base;
  const swapTimer = useRef(0);
  const dict = chatDictionaryFor(useLocale());
  const box = useRef<HTMLDivElement>(null), slot = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const outer = box.current, inner = slot.current;
    if (!outer || !inner) return;
    const fit = () => {
      inner.style.transform = "none";
      inner.style.width = "";
      inner.style.removeProperty("--panel-h");
      const natural = inner.offsetHeight, column = outer.clientWidth;
      const nav = document.querySelector("header")?.offsetHeight ?? 64;
      const room = innerHeight - nav - (matchMedia("(min-width: 1080px)").matches ? 64 : 32);
      // Scale down to fit, but not below 78%, where the text gets hard to read. A shorter screen takes the rest out of the
      // chat panel's height instead, and its taller cards scroll inside it.
      const scale = Math.min(1, Math.max(FLOOR, room / natural));
      const short = natural - room / scale;
      if (short > 0) inner.style.setProperty("--panel-h", `${parseFloat(getComputedStyle(inner).getPropertyValue("--panel-h")) - short}px`);
      inner.style.width = `${column / scale}px`;
      inner.style.transform = scale < 1 ? `scale(${scale})` : "none";
      outer.style.height = `${inner.offsetHeight * scale}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    addEventListener("resize", fit);
    return () => { observer.disconnect(); removeEventListener("resize", fit); };
  }, []);

  useEffect(() => () => clearTimeout(swapTimer.current), []);

  const pick = (option: AssistantAudience) => {
    if (option === audience) return;
    setSwap(({ base, top }) => (top ? { base, top, topIn: option === top } : { base: option, top: base, topIn: false }));
    clearTimeout(swapTimer.current);
    swapTimer.current = window.setTimeout(() => setSwap(({ base, top, topIn }) => ({ base: top && topIn ? top : base, top: null, topIn: false })), FADE_MS + 20);
  };

  return (
    <div className={s.fit} ref={box}>
    <div className={s.slot} ref={slot}>
      <div className={s.switch} role="group" aria-label={dict.switchLabel} data-pick={audience}>
        <span className={s.switchThumb} aria-hidden="true" />
        {(["team", "league"] as const).map(option => (
          <button type="button" key={option} aria-pressed={audience === option} onClick={() => pick(option)}>{dict.audiences[option]}</button>
        ))}
      </div>
      <div className={s.swap}>
        {(["team", "league"] as const).map(option => {
          const isTop = swap.top === option;
          if (swap.base !== option && !isTop) return null;
          return (
            <div key={option} className={s.layer} data-top={isTop || undefined} data-hidden={(isTop && !swap.topIn) || undefined} inert={isTop && !swap.topIn}>
              <ChatStage dict={dict} audience={option} />
            </div>
          );
        })}
      </div>
      <p className={noteClassName}>{note}</p>
    </div>
    </div>
  );
}
