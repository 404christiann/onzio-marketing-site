"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowCounterClockwise, ArrowUp, CaretDown, Microphone, Pause, Play, Plus, Waveform, X } from "@phosphor-icons/react";
import type { AssistantAudience, AssistantDictionary, AssistantQuestion } from "@/i18n/assistant";
import { Crest } from "../assistant/cards";
import { tokenize } from "../assistant/script";
import { ChatMascot } from "./chat-mascot";
import { ApprovalCard } from "./approval-card";
import { useLocale } from "../locale-context";
import { CHAT_COPIES } from "./copy";
import { PAYMENTS, PREVIEWS, VOICE_ID } from "./script";
import { PACE, STAGE, useChat, type Composer, type Turn } from "./use-chat";
import s from "./chat.module.css";

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function TurnView({ turn, q, dict, audience }: { turn: Turn; q: AssistantQuestion; dict: AssistantDictionary; audience: AssistantAudience }) {
  const { stage } = turn;
  const tokens = tokenize(q);
  const locale = useLocale();
  return (
    <div className={s.turn} data-instant={turn.instant || undefined}>
      <p className={s.user}>{q.question}</p>

      {stage >= STAGE.thinking && stage < STAGE.reply ? (
        <p className={s.thinking} aria-hidden="true">
          <span className={s.thinkingMascot} data-audience={audience}><ChatMascot audience={audience} thinking idle={false} /></span>
          <span className={s.shimmer}>{dict.thinking}</span>
        </p>
      ) : null}

      {stage >= STAGE.reply ? (
        <>
          <p className={s.srOnly}>{q.answer}</p>
          <p className={s.reply} aria-hidden="true" style={{ "--per": `${PACE.wordMs}ms` } as CSSProperties}>
            {tokens.map((token, index) => (
              <span key={index}>
                {index > 0 && !(token.kind === "word" && token.glued) ? " " : null}
                <span className={s.word} style={{ "--i": index } as CSSProperties}>
                  {token.kind === "word" ? token.text : <span className={s.entity}><Crest team={token.team} size={16} />{token.team.name}</span>}
                </span>
              </span>
            ))}
          </p>
        </>
      ) : null}

      {stage >= STAGE.card ? <ApprovalCard card={q.card} cancel={dict.cancel} payment={PAYMENTS[locale][q.id]} preview={PREVIEWS[locale][q.id]} apply={turn.apply} /> : null}
    </div>
  );
}

function Wave({ paused }: { paused: boolean }) {
  // With reduced motion the meter holds still, drawn once.
  const [bars, setBars] = useState(() => Array.from({ length: 64 }, (_, i) => (reduced() && i > 30 ? 6 + ((i * 37) % 20) : 2)));
  const n = useRef(0);
  useEffect(() => {
    if (reduced() || paused) return;
    const id = window.setInterval(() => {
      n.current++;
      const loud = n.current > 5 && n.current % 22 < 17;
      setBars(previous => [...previous.slice(1), loud ? 6 + Math.round(Math.random() * 20) : 2]);
    }, 60);
    return () => clearInterval(id);
  }, [paused]);
  return <span className={s.wave} aria-hidden="true">{bars.map((h, i) => <i key={i} style={{ height: h }} />)}</span>;
}

function ComposerView({ composer, placeholder, paused }: { composer: Composer; placeholder: string; paused: boolean }) {
  const recording = composer.mode === "recording";
  const text = composer.mode === "draft" || composer.mode === "sent" ? composer.text : "";
  return (
    <div className={s.composer} data-mode={composer.mode} aria-hidden="true">
      <span className={s.tool} data-ring={recording || undefined}>{recording ? <X size={20} /> : <Plus size={20} />}</span>
      {recording ? <Wave paused={paused} /> : (
        <span className={s.field}>
          <span className={s.placeholder} data-hidden={text ? true : undefined}>{placeholder}</span>
          {text ? <span key={text} className={s.draft} data-leaving={composer.mode === "sent" || undefined}>{text}</span> : null}
        </span>
      )}
      {recording ? <span className={`${s.tool} ${s.stop}`}><i /></span> : <span className={s.tool}><Microphone size={20} /></span>}
      <span className={`${s.tool} ${s.send}`} data-arrow={text || recording ? true : undefined} data-press={composer.mode === "sent" || undefined}>
        <span className={s.face}><Waveform size={20} weight="bold" /></span>
        <span className={s.face} data-face="arrow"><ArrowUp size={18} weight="bold" /></span>
      </span>
    </div>
  );
}

export function ChatStage({ dict, audience = "team" }: { dict: AssistantDictionary; audience?: AssistantAudience }) {
  const locale = useLocale();
  const script = dict.scripts[audience];
  const order = script.questions.map(q => q.id);
  const { turns, composer, started, playing, resting, still, pause, resume, restart, rootRef } = useChat(order, VOICE_ID[audience], id => {
    const q = script.questions.find(question => question.id === id);
    return q ? { question: q.question, tokens: tokenize(q).length } : undefined;
  });
  const log = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const flown = useRef(-1);

  useLayoutEffect(() => {
    const box = log.current, inner = list.current, last = turns[turns.length - 1];
    if (!box || !inner || !last || last.instant || last.stage !== STAGE.sent || flown.current === last.key) return;
    flown.current = last.key;
    const turn = inner.lastElementChild as HTMLElement | null, pill = turn?.firstElementChild as HTMLElement | null;
    if (!turn || !pill) return;
    const before = box.scrollTop;
    box.scrollTop = turn.offsetTop - parseFloat(getComputedStyle(box).paddingTop);
    const carried = box.scrollTop - before;
    if (reduced()) return;
    const words = rootRef.current?.querySelector<HTMLElement>("[data-leaving]");
    const from = words?.getBoundingClientRect(), to = pill.getBoundingClientRect();
    // The slot may be scaled by a CSS transform, which getBoundingClientRect includes and offsetWidth doesn't.
    const panel = rootRef.current, scale = panel ? panel.getBoundingClientRect().width / panel.offsetWidth || 1 : 1;
    const motion = { duration: 680, easing: "cubic-bezier(.32, .72, 0, 1)" };
    if (carried) inner.animate([{ transform: `translateY(${carried}px)` }, { transform: "none" }], motion);
    if (from) {
      const pad = getComputedStyle(pill);
      const dx = (from.left - to.left) / scale - parseFloat(pad.paddingLeft), dy = (from.top - to.top) / scale - parseFloat(pad.paddingTop) - carried;
      pill.animate([
        { transform: `translate(${dx}px, ${dy}px)`, backgroundColor: "rgb(227 241 231 / 0)", color: "#0d0d0d", offset: 0 },
        { backgroundColor: "rgb(227 241 231 / 0)", offset: 0.35 },
        { transform: "none", backgroundColor: "rgb(227 241 231)", color: "#0f2a1b" },
      ], motion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on each change of the turns; rootRef is stable
  }, [turns]);

  useEffect(() => {
    const box = log.current, turn = list.current?.lastElementChild as HTMLElement | null;
    if (!box || !turn) return;
    // offsetTop is measured from the thread, the nearest positioned box.
    const content = [...turn.children].reduce((bottom, child) => Math.max(bottom, (child as HTMLElement).offsetTop + (child as HTMLElement).offsetHeight), 0);
    const end = content + parseFloat(getComputedStyle(box).paddingBottom) - box.clientHeight;
    if (end > box.scrollTop + 1) box.scrollTo({ top: end, behavior: reduced() ? "auto" : "smooth" });
  }, [turns]);

  const showStartOver = !still && (!playing || resting);

  return (
    <div className={s.panel} ref={rootRef} data-started={started || undefined} data-paused={!playing || undefined}>
      <div className={s.header}>
        <p className={s.title}><b>{dict.title}</b><CaretDown size={16} aria-hidden="true" /></p>
        {still ? null : (
          <div className={s.controls}>
            <button type="button" className={s.startOver} data-shown={showStartOver || undefined} onClick={restart} tabIndex={showStartOver ? 0 : -1} aria-hidden={!showStartOver || undefined}>
              <ArrowCounterClockwise size={16} aria-hidden="true" /><span>{dict.startOver}</span>
            </button>
            <button type="button" className={s.playPause} onClick={playing ? pause : resume} aria-label={playing ? CHAT_COPIES[locale].pause : CHAT_COPIES[locale].play}>
              {playing ? <Pause size={18} weight="fill" aria-hidden="true" /> : <Play size={18} weight="fill" aria-hidden="true" />}
            </button>
          </div>
        )}
      </div>

      <div className={s.home} aria-hidden={started || undefined}>
        <span className={s.homeMascot} data-audience={audience} aria-hidden="true"><ChatMascot audience={audience} thinking={false} idle={!started} /></span>
        <h3 className={s.greeting}>{dict.greeting}</h3>
      </div>

      <div className={s.thread} ref={log} role="log" aria-live="polite" aria-label={`${dict.title}, ${script.name}`} tabIndex={0} onPointerDown={event => { if (event.pointerType !== "touch") pause(); }} onKeyDown={pause}>
        <div className={s.turns} ref={list}>
          {turns.map(turn => {
            const q = script.questions.find(question => question.id === turn.questionId);
            return q ? <TurnView key={turn.key} turn={turn} q={q} dict={dict} audience={audience} /> : null;
          })}
        </div>
      </div>

      <div className={s.dock}>
        <ComposerView composer={composer} placeholder={dict.placeholder} paused={!playing} />
      </div>
    </div>
  );
}
