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

export type Attribution = Partial<Record<AttributionKey, string>>;

export const ATTRIBUTION_COOKIE = "onzio_attr";

const DEFAULT_MAX_LENGTH = 100;
const FBCLID_MAX_LENGTH = 200;
const LANG_PATTERN = /^[a-z]{2}$/;

export function stripControlChars(value: string): string {
  let out = "";
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) continue;
    out += value[i];
  }
  return out;
}

function cleanValue(key: AttributionKey, value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = stripControlChars(value).trim();
  if (!cleaned) return undefined;
  if (key === "lang") return LANG_PATTERN.test(cleaned) ? cleaned : undefined;
  const max = key === "fbclid" ? FBCLID_MAX_LENGTH : DEFAULT_MAX_LENGTH;
  if (cleaned.length > max) return undefined;
  return cleaned;
}

export function sanitizeAttribution(input: unknown): Attribution {
  const out: Attribution = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  const record = input as Record<string, unknown>;
  for (const key of ATTRIBUTION_KEYS) {
    let value: unknown;
    try {
      value = Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;
    } catch {
      value = undefined;
    }
    const cleaned = cleanValue(key, value);
    if (cleaned !== undefined) out[key] = cleaned;
  }
  return out;
}

export function attributionFromSearch(search: string): Attribution {
  if (typeof search !== "string" || !search) return {};
  try {
    const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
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

export function parseAttributionCookie(raw: string | undefined): Attribution {
  if (typeof raw !== "string" || !raw) return {};
  try {
    const decoded = raw.startsWith("%") ? decodeURIComponent(raw) : raw;
    return sanitizeAttribution(JSON.parse(decoded));
  } catch {
    return {};
  }
}

export function fbclidAtFromCookie(raw: string | undefined): number | undefined {
  if (typeof raw !== "string" || !raw) return undefined;
  try {
    const decoded = raw.startsWith("%") ? decodeURIComponent(raw) : raw;
    const parsed: unknown = JSON.parse(decoded);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return undefined;
    const record = parsed as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(record, "fbclidAt")) return undefined;
    const value = record.fbclidAt;
    const ms = typeof value === "string" && /^\d{1,16}$/.test(value) ? Number(value) : value;
    return typeof ms === "number" && Number.isSafeInteger(ms) && ms > 0 ? ms : undefined;
  } catch {
    return undefined;
  }
}

export function mergeFirstTouch(existing: Attribution, incoming: Attribution): Attribution {
  const first = sanitizeAttribution(existing);
  const next = sanitizeAttribution(incoming);
  if (Object.keys(first).length === 0) return next;
  const out: Attribution = { ...next };
  for (const key of ATTRIBUTION_KEYS) {
    const value = first[key];
    if (value !== undefined) out[key] = value;
  }
  return out;
}
