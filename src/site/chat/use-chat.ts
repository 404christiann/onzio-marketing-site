"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const STAGE = { sent: 0, thinking: 1, reply: 2, card: 3 } as const;

export type Turn = { key: number; questionId: string; stage: number; instant: boolean; apply: boolean };

export type Composer = { mode: "idle" } | { mode: "draft"; text: string } | { mode: "recording" } | { mode: "sent"; text: string };

// The pace, in milliseconds.
export const PACE = {
  /** Before the first prompt: the start screen, still. */
  firstPromptAfter: 900,
  /** A prompt lands in the composer and sits there this long before it is sent. */
  draftPause: 1100,
  /** Voice: the recorder runs this long, then the words land in the composer. */
  recordMs: 2800,
  /** The sent prompt lifts out of the composer over this long. */
  leaveMs: 240,
  /** After the send, "Thinking" shows, then the reply streams a word at a time. */
  thinkingAt: 450,
  thinkingMs: 1700,
  wordMs: 45,
  cardAfterReply: 250,
  /** How long a card waits before the demo presses its Apply, and the rest after it before the next prompt. */
  applyAfterCard: 2600,
  nextAfterApply: 1800,
  /** After the last card the demo rests (Start over shows), clears to the start screen, and plays again. */
  restAfterLast: 4000,
  homeBeforeLoop: 700,
};

const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

type Lookup = (questionId: string) => { question: string; tokens: number } | undefined;
type Job = { at: number; run: () => void };

class Clock {
  private base = 0;
  private since = 0;
  private running = false;
  private jobs: Job[] = [];
  private timer = 0;

  private now() { return this.running ? this.base + performance.now() - this.since : this.base; }

  private wake() {
    clearTimeout(this.timer);
    if (!this.running || this.jobs.length === 0) return;
    const due = Math.min(...this.jobs.map(job => job.at));
    this.timer = window.setTimeout(() => {
      const t = this.now() + 1;
      const ready = this.jobs.filter(job => job.at <= t).sort((a, b) => a.at - b.at);
      this.jobs = this.jobs.filter(job => job.at > t);
      ready.forEach(job => job.run());
      this.wake();
    }, Math.max(0, due - this.now()));
  }

  later(ms: number, run: () => void) { this.jobs.push({ at: this.now() + ms, run }); this.wake(); }

  pause() {
    if (!this.running) return false;
    this.base = this.now();
    this.running = false;
    clearTimeout(this.timer);
    return true;
  }

  resume() {
    if (this.running) return false;
    this.since = performance.now();
    this.running = true;
    this.wake();
    return true;
  }

  reset() { clearTimeout(this.timer); this.jobs = []; this.base = 0; this.running = false; }
}

export function useChat(order: string[], voiceId: string, lookup: Lookup) {
  const still = reducedMotion();
  const [turns, setTurns] = useState<Turn[]>(() => (still ? order.map((questionId, key) => ({ key, questionId, stage: STAGE.card, instant: true, apply: false })) : []));
  const [composer, setComposer] = useState<Composer>({ mode: "idle" });
  const [started, setStarted] = useState(still);
  const [playing, setPlaying] = useState(!still);
  const [resting, setResting] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const [clock] = useState(() => new Clock());
  const nextKey = useRef(0);
  const later = (ms: number, run: () => void) => clock.later(ms, run);

  const setStage = (key: number, patch: Partial<Turn>) => setTurns(previous => previous.map(turn => (turn.key === key ? { ...turn, ...patch } : turn)));

  const ask = (questionId: string) => {
    const entry = lookup(questionId);
    if (!entry) return 0;
    const key = nextKey.current++;
    let t = 0;
    if (questionId === voiceId) {
      setComposer({ mode: "recording" });
      t += PACE.recordMs;
      later(t, () => setComposer({ mode: "draft", text: entry.question }));
    } else {
      setComposer({ mode: "draft", text: entry.question });
    }
    t += PACE.draftPause;
    later(t, () => {
      setComposer({ mode: "sent", text: entry.question });
      setStarted(true);
      setTurns(previous => [...previous, { key, questionId, stage: STAGE.sent, instant: false, apply: false }]);
    });
    later(t + PACE.leaveMs, () => setComposer({ mode: "idle" }));
    const thinking = t + PACE.thinkingAt, reply = thinking + PACE.thinkingMs, card = reply + entry.tokens * PACE.wordMs + PACE.cardAfterReply;
    later(thinking, () => setStage(key, { stage: STAGE.thinking }));
    later(reply, () => setStage(key, { stage: STAGE.reply }));
    later(card, () => setStage(key, { stage: STAGE.card }));
    later(card + PACE.applyAfterCard, () => setStage(key, { apply: true }));
    return card;
  };

  const play = (index: number) => {
    const cardIn = ask(order[index]);
    const applied = cardIn + PACE.applyAfterCard;
    if (index < order.length - 1) { later(applied + PACE.nextAfterApply, () => play(index + 1)); return; }
    later(applied, () => setResting(true));
    later(applied + PACE.restAfterLast, () => {
      setResting(false);
      setTurns([]);
      setComposer({ mode: "idle" });
      setStarted(false);
      later(PACE.homeBeforeLoop, () => play(0));
    });
  };

  const pause = useCallback(() => { if (clock.pause()) setPlaying(false); }, [clock]);
  const resume = useCallback(() => { if (clock.resume()) setPlaying(true); }, [clock]);

  const restart = useCallback(() => {
    clock.reset();
    setTurns([]);
    setComposer({ mode: "idle" });
    setStarted(false);
    setResting(false);
    clock.resume();
    setPlaying(true);
    later(PACE.firstPromptAfter, () => play(0));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the script never changes
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || still) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5) return;
      observer.disconnect();
      clock.resume();
      later(PACE.firstPromptAfter, () => play(0));
    }, { threshold: 0.5 });
    observer.observe(root);
    return () => { observer.disconnect(); clock.reset(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- set up once
  }, []);

  return { turns, composer, started, playing, resting, still, pause, resume, restart, rootRef };
}
