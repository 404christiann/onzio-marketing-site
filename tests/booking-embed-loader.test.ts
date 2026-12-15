import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createEmbedScriptTracker,
  isEmbedExecuted,
  resetStaleEmbed,
  waitForEmbedReady,
} from "../src/lib/booking/embed-loader.ts";

type FakeScript = {
  src: string;
  remove(): void;
  addEventListener(type: string, listener: () => void): void;
  fire(type: "load" | "error"): void;
};

function fakeDoc(srcs: string[]) {
  const removed: string[] = [];
  let scripts: FakeScript[] = [];
  function add(src: string): FakeScript {
    const handlers: Record<string, Array<() => void>> = {};
    const script: FakeScript = {
      src,
      remove() {
        removed.push(src);
        scripts = scripts.filter((s) => s !== script);
      },
      addEventListener(type, listener) {
        (handlers[type] ??= []).push(listener);
      },
      fire(type) {
        for (const l of handlers[type] ?? []) l();
      },
    };
    scripts.push(script);
    return script;
  }
  const initial = srcs.map(add);
  const tracker = createEmbedScriptTracker({
    findScripts: () => scripts.filter((s) => s.src.includes("embed.js")),
  });
  return { tracker, removed, add, initial, count: () => scripts.length };
}

test("tag still loading is never removed, even if Cal.loaded is set", () => {
  const Cal = Object.assign(() => {}, { loaded: true });
  const d = fakeDoc(["https://app.cal.com/embed/embed.js"]);
  assert.equal(d.tracker.getState(), "loading");
  assert.equal(resetStaleEmbed({ Cal }, d.tracker), false);
  assert.deepEqual(d.removed, []);
  assert.equal(Cal.loaded, true);
});

test("reset happens only after a real error event: tag removed, Cal.loaded cleared", () => {
  const Cal = Object.assign(() => {}, { loaded: true });
  const d = fakeDoc(["https://app.cal.com/embed/embed.js", "https://example.com/other.js"]);
  d.tracker.refresh();
  d.initial[0].fire("error");
  assert.equal(d.tracker.getState(), "errored");
  assert.equal(resetStaleEmbed({ Cal }, d.tracker), true);
  assert.deepEqual(d.removed, ["https://app.cal.com/embed/embed.js"]);
  assert.equal(Cal.loaded, false);
  assert.equal(d.tracker.getState(), "none");
});

test("a loaded tag is not removed", () => {
  const Cal = { loaded: true } as Record<string, unknown>;
  const d = fakeDoc(["https://app.cal.com/embed/embed.js"]);
  d.tracker.refresh();
  d.initial[0].fire("load");
  assert.equal(d.tracker.getState(), "loaded");
  assert.equal(resetStaleEmbed({ Cal }, d.tracker), false);
  assert.deepEqual(d.removed, []);
});

test("Cal.loaded alone (no tag at all) is reset", () => {
  const Cal = { loaded: true } as Record<string, unknown>;
  const d = fakeDoc([]);
  assert.equal(resetStaleEmbed({ Cal }, d.tracker), true);
  assert.equal(Cal.loaded, false);
});

test("nothing is reset when embed.js has executed", () => {
  const Cal = Object.assign(() => {}, { loaded: true, instance: {} });
  const d = fakeDoc(["https://app.cal.com/embed/embed.js"]);
  d.tracker.refresh();
  d.initial[0].fire("error");
  assert.equal(isEmbedExecuted({ Cal }), true);
  assert.equal(resetStaleEmbed({ Cal }, d.tracker), false);
  assert.deepEqual(d.removed, []);
  assert.equal(Cal.loaded, true);
});

test("first attempt with no Cal and no script is a no-op", () => {
  const d = fakeDoc([]);
  assert.equal(resetStaleEmbed({}, d.tracker), false);
  assert.deepEqual(d.removed, []);
  assert.equal(isEmbedExecuted({}), false);
});

test("tracker attaches listeners once per tag and notifies subscribers", () => {
  const d = fakeDoc(["https://app.cal.com/embed/embed.js"]);
  const seen: string[] = [];
  d.tracker.subscribe((state) => seen.push(state));
  d.tracker.refresh();
  d.tracker.refresh();
  d.initial[0].fire("load");
  d.initial[0].fire("load");
  d.initial[0].fire("error");
  assert.deepEqual(seen, ["loaded"]);
});

test("second click while loading reuses the tag; a new tag appears only after an error", async () => {
  const Cal = Object.assign(() => {}, { loaded: true }) as unknown as Record<string, unknown>;
  const d = fakeDoc(["https://app.cal.com/embed/embed.js"]);
  const env = { Cal };
  const first = waitForEmbedReady({ isExecuted: () => isEmbedExecuted(env), tracker: d.tracker });
  assert.equal(resetStaleEmbed(env, d.tracker), false);
  assert.equal(d.count(), 1);
  assert.deepEqual(d.removed, []);
  const firstResult = assert.rejects(first);
  d.initial[0].fire("error");
  await firstResult;
  assert.equal(resetStaleEmbed(env, d.tracker), true);
  assert.equal(Cal.loaded, false);
  assert.equal(d.count(), 0);
  const fresh = d.add("https://app.cal.com/embed/embed.js");
  assert.equal(d.tracker.getState(), "loading");
  const ready = waitForEmbedReady({ isExecuted: () => isEmbedExecuted(env), tracker: d.tracker });
  Cal.instance = {};
  fresh.fire("load");
  await ready;
});

test("waitForEmbedReady has no time cap: pending while the tag loads, rejects on error", async () => {
  const d = fakeDoc(["https://app.cal.com/embed/embed.js"]);
  let settled = false;
  const p = waitForEmbedReady({ isExecuted: () => false, tracker: d.tracker });
  p.then(
    () => (settled = true),
    () => (settled = true),
  );
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(settled, false);
  const assertion = assert.rejects(p);
  d.initial[0].fire("error");
  await assertion;
});

test("waitForEmbedReady rejects when no embed.js tag exists and it has not executed", async () => {
  const d = fakeDoc([]);
  await assert.rejects(waitForEmbedReady({ isExecuted: () => false, tracker: d.tracker }));
});
