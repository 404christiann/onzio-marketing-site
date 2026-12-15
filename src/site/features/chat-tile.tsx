"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { getAssistantDictionary, type AssistantAudience, type AssistantDictionary } from "@/i18n/assistant";
import type { Locale } from "@/i18n/locales";
import { useLocale } from "../locale-context";
import { chatDictionaryFor } from "../chat/script";
import { REFLECTION, Reflection } from "./reflection";
import c from "../chat/chat.module.css";
import p from "./job-scenes.module.css";

const ChatStage = dynamic(() => import("../chat/chat-stage").then(module => module.ChatStage), { ssr: false, loading: () => <div className={c.panelGhost} /> });

function dictFor(audience: AssistantAudience, id: string, locale: Locale): AssistantDictionary | undefined {
  const full = getAssistantDictionary(locale).scripts, proto = chatDictionaryFor(locale);
  const q = full[audience].questions.find(question => question.id === id);
  if (!q) return undefined;
  return { ...proto, scripts: { ...proto.scripts, [audience]: { ...full[audience], questions: [q] } } };
}

const MIN_W = 380;
const MAX_W = 560;

/**
 * How tall each job's whole exchange is (request, reply and card, with the chat's header and composer), in the chat's
 * own pixels, at a few layout widths. Measured with every exchange shown finished (reduced motion), plus a little air.
 * `fitExchange` uses it to pick the largest size at which the whole exchange shows, so nobody scrolls inside the chat.
 */
const NEED_AT = [380, 460, 560, 660, 760];
const NEED: Record<string, number[]> = {
  team_schedule: [595, 563, 525, 515, 515],
  league_schedule: [595, 563, 525, 515, 515],
  team_roster: [599, 577, 567, 567, 515],
  team_registration: [632, 626, 568, 568, 568],
  team_tryouts: [806, 806, 744, 744, 744],
  team_waivers: [620, 620, 596, 568, 568],
  league_standings: [608, 606, 568, 568, 568],
  league_tournament_result: [718, 702, 692, 692, 692],
  league_tournament_setup: [804, 804, 764, 736, 712],
};
const AIR = 16;

function needAt(id: string, w: number) {
  const row = NEED[id];
  if (!row) return 0;
  if (w <= NEED_AT[0]) return row[0] + AIR;
  for (let i = 1; i < NEED_AT.length; i++) {
    if (w <= NEED_AT[i]) {
      const t = (w - NEED_AT[i - 1]) / (NEED_AT[i] - NEED_AT[i - 1]);
      return row[i - 1] + (row[i] - row[i - 1]) * t + AIR;
    }
  }
  return row[row.length - 1] + AIR;
}

// The reflection's timing, in ms: it rises this long after the card is applied (the green glow first), the change
// plays once it has landed, and it stays at least this long, over the chat's rest and its return to the start screen.
const RISE_AFTER = 900;
const PLAY_AFTER = 700;
const HOLD = 4600;
/** The exit transition's length in reflection.module.css. The page resets and remounts only after it, out of sight. */
const EXIT_MS = 420;

function useReflection(root: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  const [shown, setShown] = useState(false);
  const [live, setLive] = useState(false);
  const [take, setTake] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!el || !enabled) return;
    let up = false, since = 0;
    const timers = new Set<number>();
    const later = (ms: number, run: () => void) => { const t = window.setTimeout(() => { timers.delete(t); run(); }, ms); timers.add(t); };
    const clear = () => { timers.forEach(t => clearTimeout(t)); timers.clear(); };
    // The page leaves as it is, with its change still on; once it is out of sight it is reset and mounted fresh, so the
    // next rise always starts from its away state and glides instead of appearing.
    const away = () => { setShown(false); later(EXIT_MS, () => { setLive(false); setTake(n => n + 1); }); };
    const hide = () => { clear(); up = false; away(); };
    const check = () => {
      const card = el.querySelector(`.${c.card}`), applied = card?.hasAttribute("data-applied") ?? false;
      if (applied && !up) {
        up = true;
        later(RISE_AFTER, () => { since = performance.now(); setShown(true); later(PLAY_AFTER, () => setLive(true)); });
      } else if (!applied && up) {
        if (card || !since) hide();
        else { up = false; later(Math.max(0, HOLD - (performance.now() - since)), away); }
      }
    };
    const observer = new MutationObserver(check);
    observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-applied"] });
    return () => { observer.disconnect(); clear(); };
  }, [root, enabled]);
  return { shown, live, take };
}

export function ChatTile({ audience, id, fitExchange = false }: { audience: AssistantAudience; id: string; fitExchange?: boolean }) {
  const locale = useLocale();
  const [dict] = useState(() => dictFor(audience, id, locale));
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ width: number; height: number; scale: number } | null>(null);
  const site = useReflection(box, Boolean(REFLECTION[id]));

  useLayoutEffect(() => {
    const outer = box.current;
    if (!outer) return;
    const measure = () => {
      const w = outer.clientWidth, h = outer.clientHeight;
      if (!w || !h) return;
      let width = Math.min(MAX_W, Math.max(MIN_W, w));
      if (fitExchange && NEED[id]) {
        while (width < 1000 && (h * width) / w < needAt(id, width)) width += 10;
      }
      const scale = w / width;
      setFit({ width, height: h / scale, scale });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    return () => observer.disconnect();
  }, [fitExchange, id]);

  if (!dict) return null;
  return (
    <div className={p.fit} ref={box}>
      {fit ? (
        <div
          className={`${c.tokens} ${p.chat}`}
          data-fit-exchange={fitExchange || undefined}
          data-reflecting={site.shown || undefined}
          style={{ width: fit.width, "--panel-h": `${fit.height}px`, transform: fit.scale === 1 ? "none" : `scale(${fit.scale})` } as CSSProperties}
        >
          <ChatStage dict={dict} audience={audience} />
          {REFLECTION[id] ? (
            <div className={p.reflect} data-shown={site.shown || undefined}>
              <Reflection key={site.take} id={id} live={site.live} />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
