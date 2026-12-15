import { test } from "node:test";
import assert from "node:assert/strict";
import { EMBED_READY_TIMEOUT_MS, createBookingOpener } from "../src/lib/booking/fallback.ts";

type Pending = { id: number; at: number; callback: () => void };

function setup() {
  let now = 0;
  let nextId = 1;
  let timers: Pending[] = [];
  let loaded = false;
  let resolveLoad: Array<() => void> = [];
  const rejectLoad: Array<() => void> = [];
  const state = { loadCalls: 0, openCalls: 0, fallbacks: 0 };

  const opener = createBookingOpener({
    load: () => {
      state.loadCalls += 1;
      return new Promise<void>((resolve, reject) => {
        resolveLoad.push(() => {
          loaded = true;
          resolve();
        });
        rejectLoad.push(() => reject(new Error("blocked")));
      });
    },
    isLoaded: () => loaded,
    openModal: () => {
      state.openCalls += 1;
    },
    onFallback: () => {
      state.fallbacks += 1;
    },
    setTimer: (callback, ms) => {
      const timer = { id: nextId, at: now + ms, callback };
      nextId += 1;
      timers.push(timer);
      return timer.id;
    },
    clearTimer: (handle) => {
      timers = timers.filter((timer) => timer.id !== handle);
    },
  });

  return {
    opener,
    state,
    pendingTimers: () => timers.length,
    advance(ms: number) {
      now += ms;
      const due = timers.filter((timer) => timer.at <= now).sort((a, b) => a.at - b.at);
      timers = timers.filter((timer) => timer.at > now);
      for (const timer of due) timer.callback();
    },
    embedExecutes() {
      const fns = resolveLoad;
      resolveLoad = [];
      for (const fn of fns) fn();
    },
    failLatestLoad() {
      rejectLoad[rejectLoad.length - 1]?.();
    },
    flush: () => new Promise<void>((resolve) => setImmediate(resolve)),
  };
}

test("timeout constant is 4000 ms", () => {
  assert.equal(EMBED_READY_TIMEOUT_MS, 4000);
});

test("ready before the timeout opens the modal once, no fallback", async () => {
  const t = setup();
  t.opener.click();
  assert.equal(t.state.openCalls, 0, "modal is not queued before embed.js has executed");
  t.advance(EMBED_READY_TIMEOUT_MS - 1);
  t.embedExecutes();
  await t.flush();
  t.advance(EMBED_READY_TIMEOUT_MS * 2);
  assert.equal(t.state.fallbacks, 0);
  assert.equal(t.state.openCalls, 1);
  assert.equal(t.pendingTimers(), 0);
});

test("late embed after the fallback never opens the modal; a later click does, immediately", async () => {
  const t = setup();
  t.opener.click();
  t.advance(EMBED_READY_TIMEOUT_MS);
  assert.equal(t.state.fallbacks, 1);
  t.advance(1500);
  t.embedExecutes();
  await t.flush();
  assert.equal(t.state.openCalls, 0, "expired attempt must not open the modal");
  assert.equal(t.state.fallbacks, 1);

  t.opener.click();
  assert.equal(t.state.openCalls, 1, "embed.js has executed, so open right away");
  assert.equal(t.state.loadCalls, 1);
  assert.equal(t.pendingTimers(), 0);
  t.advance(EMBED_READY_TIMEOUT_MS * 3);
  assert.equal(t.state.fallbacks, 1);
});

test("embed still loading: each later click is a fresh attempt with its own 4 s timer, reusing the load", async () => {
  const t = setup();
  t.opener.click();
  assert.equal(t.state.loadCalls, 1);
  t.advance(EMBED_READY_TIMEOUT_MS - 1);
  assert.equal(t.state.fallbacks, 0);
  t.advance(1);
  assert.equal(t.state.fallbacks, 1);

  t.opener.click();
  assert.equal(t.state.loadCalls, 1, "load still in flight, so it is reused");
  t.advance(EMBED_READY_TIMEOUT_MS - 1);
  assert.equal(t.state.fallbacks, 1);
  t.advance(1);
  assert.equal(t.state.fallbacks, 2);
  assert.equal(t.state.openCalls, 0);
});

test("nothing happening: the 4 s timeout falls back exactly once", async () => {
  const t = setup();
  t.opener.click();
  t.advance(EMBED_READY_TIMEOUT_MS * 5);
  await t.flush();
  assert.equal(t.state.fallbacks, 1);
  assert.equal(t.state.openCalls, 0);
});

test("an error falls back immediately (before 4 s) and the next click retries the load", async () => {
  const t = setup();
  t.opener.click();
  t.advance(1000);
  t.failLatestLoad();
  await t.flush();
  assert.equal(t.state.fallbacks, 1);
  t.opener.click();
  assert.equal(t.state.loadCalls, 2);
});

test("click after the fallback while still loading, then load: that live attempt opens once", async () => {
  const t = setup();
  t.opener.click();
  t.advance(EMBED_READY_TIMEOUT_MS);
  t.advance(2200);
  t.opener.click();
  assert.equal(t.state.loadCalls, 1);
  t.embedExecutes();
  await t.flush();
  assert.equal(t.state.openCalls, 1);
  assert.equal(t.state.fallbacks, 1);
});

test("superseded attempt: only one fallback in total", async () => {
  const t = setup();
  t.opener.click();
  t.advance(2000);
  t.opener.click();
  t.advance(3999);
  assert.equal(t.state.fallbacks, 0, "old attempt's timer was cancelled");
  t.advance(1);
  assert.equal(t.state.fallbacks, 1);
  t.advance(EMBED_READY_TIMEOUT_MS * 2);
  assert.equal(t.state.fallbacks, 1);
});

test("load rejecting falls back immediately and the next click retries", async () => {
  const t = setup();
  t.opener.click();
  t.failLatestLoad();
  await t.flush();
  assert.equal(t.state.fallbacks, 1);
  assert.equal(t.pendingTimers(), 0);
  t.advance(EMBED_READY_TIMEOUT_MS * 2);
  assert.equal(t.state.fallbacks, 1);

  t.opener.click();
  assert.equal(t.state.loadCalls, 2);
  t.embedExecutes();
  await t.flush();
  assert.equal(t.state.openCalls, 1);
  assert.equal(t.state.fallbacks, 1);
});

test("repeated clicks while an attempt is pending queue one load and one modal", async () => {
  const t = setup();
  t.opener.click();
  t.opener.click();
  t.opener.click();
  assert.equal(t.state.loadCalls, 1);
  assert.equal(t.pendingTimers(), 1);
  t.embedExecutes();
  await t.flush();
  assert.equal(t.state.openCalls, 1);
  assert.equal(t.state.fallbacks, 0);
});

test("once loaded, later clicks open directly with no fallback", async () => {
  const t = setup();
  t.opener.click();
  t.embedExecutes();
  await t.flush();
  t.opener.click();
  t.opener.click();
  assert.equal(t.state.openCalls, 3);
  assert.equal(t.state.loadCalls, 1);
  t.advance(EMBED_READY_TIMEOUT_MS * 3);
  assert.equal(t.state.fallbacks, 0);
});
