export const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "ref",
  "lang",
] as const;

export type AttributionKey = (typeof ATTRIBUTION_KEYS)[number];
export type Attribution = Partial<Record<AttributionKey, string>> & {
  fbclidAt?: number;
};

export const ATTRIBUTION_COOKIE = "onzio_attr";
export const ATTRIBUTION_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

const DEFAULT_MAX_LENGTH = 100;
const FBCLID_MAX_LENGTH = 200;
const LANG_PATTERN = /^[a-z]{2}$/;
const MIN_CAPTURE_MS = 1_000_000_000_000;
const MAX_CAPTURE_MS = 32_503_680_000_000;

function sanitizeCaptureMs(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) return undefined;
  if (value < MIN_CAPTURE_MS || value > MAX_CAPTURE_MS) return undefined;
  return value;
}

function stripControlChars(value: string): string {
  let out = "";
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) continue;
    out += character;
  }
  return out;
}

function sanitizeValue(key: AttributionKey, value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = stripControlChars(value).trim();
  if (!cleaned) return undefined;
  const maxLength = key === "fbclid" ? FBCLID_MAX_LENGTH : DEFAULT_MAX_LENGTH;
  if (cleaned.length > maxLength) return undefined;
  if (key === "lang" && !LANG_PATTERN.test(cleaned)) return undefined;
  return cleaned;
}

export function sanitizeAttribution(input: unknown): Attribution {
  const result: Attribution = {};
  try {
    if (!input || typeof input !== "object" || Array.isArray(input)) return result;
    const source = input as Record<string, unknown>;
    for (const key of ATTRIBUTION_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
      const value = sanitizeValue(key, source[key]);
      if (value !== undefined) result[key] = value;
    }
    if (result.fbclid !== undefined && Object.prototype.hasOwnProperty.call(source, "fbclidAt")) {
      const at = sanitizeCaptureMs(source.fbclidAt);
      if (at !== undefined) result.fbclidAt = at;
    }
  } catch {
    return {};
  }
  return result;
}

export function attributionFromSearch(search: string): Attribution {
  try {
    const params = new URLSearchParams(typeof search === "string" ? search : "");
    const raw: Record<string, string> = {};
    for (const key of ATTRIBUTION_KEYS) {
      const value = params.get(key);
      if (value !== null) raw[key] = value;
    }
    return sanitizeAttribution(raw);
  } catch {
    return {};
  }
}

export function mergeFirstTouch(existing: Attribution, incoming: Attribution): Attribution {
  const safeExisting = sanitizeAttribution(existing);
  const safeIncoming = sanitizeAttribution(incoming);
  if (Object.keys(safeExisting).length === 0) return safeIncoming;
  const merged: Attribution = { ...safeExisting };
  for (const key of ATTRIBUTION_KEYS) {
    if (merged[key] === undefined && safeIncoming[key] !== undefined) {
      merged[key] = safeIncoming[key];
      if (key === "fbclid" && safeIncoming.fbclidAt !== undefined) merged.fbclidAt = safeIncoming.fbclidAt;
    }
  }
  return merged;
}

export function serializeAttributionCookie(a: Attribution): string {
  return encodeURIComponent(JSON.stringify(sanitizeAttribution(a)));
}

export function parseAttributionCookie(raw: string | undefined): Attribution {
  if (typeof raw !== "string" || raw.length === 0) return {};
  try {
    let decoded = raw;
    // Cookie readers may already have decoded the value; JSON never starts with "%".
    if (raw.startsWith("%")) decoded = decodeURIComponent(raw);
    return sanitizeAttribution(JSON.parse(decoded));
  } catch {
    return {};
  }
}

export function formatAttributionText(a: Attribution): string[] {
  const safe = sanitizeAttribution(a);
  const lines: string[] = [];
  for (const key of ATTRIBUTION_KEYS) {
    const value = safe[key];
    if (value !== undefined) lines.push(`${key}: ${value}`);
  }
  return lines;
}
