const EVENT_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export function createEventId(random?: () => string): string {
  if (random) return random();
  const cryptoApi = globalThis.crypto;
  // randomUUID only exists in secure contexts; fall back to getRandomValues so a submit never throws.
  if (typeof cryptoApi?.randomUUID === "function") return cryptoApi.randomUUID();
  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function isValidEventId(v: unknown): v is string {
  return typeof v === "string" && EVENT_ID_PATTERN.test(v);
}

export function createDeduper(): { shouldFire(name: string, eventId: string): boolean } {
  const seen = new Set<string>();
  return {
    shouldFire(name: string, eventId: string): boolean {
      const key = JSON.stringify([name, eventId]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    },
  };
}
