// getCalApi() resolves even when cal.com's embed.js never loads, so a click can silently do nothing.

export const EMBED_READY_TIMEOUT_MS = 4000;

type BookingOpenerDeps = {
  load(): Promise<void>;
  isLoaded(): boolean;
  openModal(): void;
  onFallback(): void;
  setTimer(callback: () => void, ms: number): unknown;
  clearTimer(handle: unknown): void;
};

export function createBookingOpener(deps: BookingOpenerDeps): { click(): void } {
  let attempt = 0;
  let pending = false;
  let timer: unknown;
  let hasTimer = false;
  let inflight: Promise<void> | undefined;

  function clearPending(): void {
    pending = false;
    if (hasTimer) {
      deps.clearTimer(timer);
      hasTimer = false;
      timer = undefined;
    }
  }

  return {
    click(): void {
      if (deps.isLoaded()) {
        attempt += 1;
        clearPending();
        deps.openModal();
        return;
      }
      clearPending();
      attempt += 1;
      const mine = attempt;
      pending = true;
      const current = () => pending && attempt === mine;

      hasTimer = true;
      timer = deps.setTimer(() => {
        hasTimer = false;
        timer = undefined;
        if (!current()) return;
        pending = false;
        deps.onFallback();
      }, EMBED_READY_TIMEOUT_MS);

      if (!inflight) {
        const started = deps.load();
        const settle = () => {
          if (inflight === started) inflight = undefined;
        };
        started.then(settle, settle);
        inflight = started;
      }
      inflight.then(
        () => {
          if (!current()) return;
          clearPending();
          deps.openModal();
        },
        () => {
          if (!current()) return;
          clearPending();
          deps.onFallback();
        },
      );
    },
  };
}
