// cal.com's embed snippet behind getCalApi() sets Cal.loaded = true when it appends the script and never resets it,
// so after a failed load, later calls would not append a fresh script.

type ScriptLike = {
  src?: string;
  remove(): void;
  addEventListener(type: string, listener: () => void): void;
};

type EmbedEnv = {
  Cal?: unknown;
};

type EmbedScriptState = "none" | "loading" | "loaded" | "errored";

type EmbedScriptTracker = {
  refresh(): void;
  getState(): EmbedScriptState;
  subscribe(listener: (state: EmbedScriptState) => void): () => void;
  removeErrored(): number;
};

export function createEmbedScriptTracker(deps: {
  findScripts(): Iterable<ScriptLike>;
}): EmbedScriptTracker {
  const tags = new Map<ScriptLike, "loading" | "loaded" | "errored">();
  const listeners = new Set<(state: EmbedScriptState) => void>();

  function aggregate(): EmbedScriptState {
    const states = Array.from(tags.values());
    if (states.includes("loading")) return "loading";
    if (states.includes("loaded")) return "loaded";
    if (states.includes("errored")) return "errored";
    return "none";
  }

  function notify(): void {
    const state = aggregate();
    for (const listener of Array.from(listeners)) listener(state);
  }

  function refresh(): void {
    for (const script of Array.from(deps.findScripts())) {
      if (tags.has(script)) continue;
      tags.set(script, "loading");
      script.addEventListener("load", () => {
        if (tags.get(script) !== "loading") return;
        tags.set(script, "loaded");
        notify();
      });
      script.addEventListener("error", () => {
        if (tags.get(script) !== "loading") return;
        tags.set(script, "errored");
        notify();
      });
    }
  }

  return {
    refresh,
    getState() {
      refresh();
      return aggregate();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    removeErrored() {
      let removed = 0;
      for (const [script, state] of Array.from(tags)) {
        if (state !== "errored") continue;
        script.remove();
        tags.delete(script);
        removed += 1;
      }
      return removed;
    },
  };
}

function asCalObject(value: unknown): Record<string, unknown> | undefined {
  if ((typeof value === "object" && value !== null) || typeof value === "function") {
    return value as Record<string, unknown>;
  }
  return undefined;
}

// embed.js sets Cal.instance when it runs, so its presence means it executed.
export function isEmbedExecuted(env: EmbedEnv): boolean {
  const cal = asCalObject(env.Cal);
  return cal !== undefined && Boolean(cal.instance);
}

export function resetStaleEmbed(env: EmbedEnv, tracker: EmbedScriptTracker): boolean {
  if (isEmbedExecuted(env)) return false;
  const state = tracker.getState();
  if (state === "loading" || state === "loaded") return false;
  const cal = asCalObject(env.Cal);
  const removed = tracker.removeErrored();
  const flagged = cal !== undefined && Object.prototype.hasOwnProperty.call(cal, "loaded") && Boolean(cal.loaded);
  if (removed === 0 && !flagged) return false;
  if (cal !== undefined) cal.loaded = false;
  return true;
}

export function waitForEmbedReady(deps: {
  isExecuted(): boolean;
  tracker: EmbedScriptTracker;
}): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false;
    const unsubscribe = deps.tracker.subscribe(evaluate);
    function evaluate(state: EmbedScriptState): void {
      if (settled) return;
      if (deps.isExecuted()) {
        settled = true;
        unsubscribe();
        resolve();
      } else if (state !== "loading") {
        settled = true;
        unsubscribe();
        reject(new Error("embed.js did not execute"));
      }
    }
    evaluate(deps.tracker.getState());
  });
}
