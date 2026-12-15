import { ATTRIBUTION_KEYS, sanitizeAttribution, stripControlChars } from "./attribution.ts";
import type { Attribution } from "./attribution.ts";
import { isAudience } from "../tracking/audience.ts";
import type { Audience } from "../tracking/audience.ts";
import { isPageType } from "../tracking/page-context.ts";
import type { PageType } from "../tracking/page-context.ts";

// Booking metadata travels through cal.com as `metadata[key]` prefill params and comes back on the webhook's
// `payload.metadata`, so it must never carry PII.

const CAL_LINK_PATTERN = /^[A-Za-z0-9._/-]{1,100}$/;
const LANG_PATTERN = /^[a-z]{2}$/;
const FB_COOKIE_PATTERN = /^[A-Za-z0-9._-]{1,200}$/;
const USER_AGENT_MAX_LENGTH = 300;

export const BOOKING_SOURCE_KEY = "onzio_src";
export const BOOKING_SOURCE_VALUE = "site_button";

export function sanitizeUserAgent(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = stripControlChars(value).trim().slice(0, USER_AGENT_MAX_LENGTH).trim();
  return cleaned || undefined;
}

export function normalizeCalLink(raw: string | undefined): string | undefined {
  if (typeof raw !== "string") return undefined;
  let value = raw.trim();
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) {
    try {
      value = new URL(value).pathname.replace(/^\/+/, "");
    } catch {
      return undefined;
    }
  }
  if (!value || value.includes("..") || !CAL_LINK_PATTERN.test(value)) return undefined;
  return value;
}

type BookingConfigInput = {
  attribution: Attribution;
  lang: string | undefined;
  blocked: boolean;
  fbp: string | undefined;
  fbc: string | undefined;
  userAgent?: string | undefined;
  audience?: Audience | undefined;
  pageType?: PageType | undefined;
};

function validFbCookie(value: unknown): string | undefined {
  return typeof value === "string" && FB_COOKIE_PATTERN.test(value) ? value : undefined;
}

// Meta's fbc format: fb.<subdomainIndex>.<creationTimeMs>.<fbclid>.
export function fbcFromFbclid(fbclid: unknown, captureMs: unknown): string | undefined {
  if (typeof fbclid !== "string" || !FB_COOKIE_PATTERN.test(fbclid)) return undefined;
  if (typeof captureMs !== "number" || !Number.isSafeInteger(captureMs) || captureMs <= 0) return undefined;
  return validFbCookie(`fb.1.${captureMs}.${fbclid}`);
}

export function resolveFbc(input: {
  blocked: boolean;
  fbcCookie: string | undefined;
  fbclid: string | undefined;
  fbclidAtMs: number | undefined;
  nowMs: number;
}): string | undefined {
  if (input.blocked) return undefined;
  const fromCookie = validFbCookie(input.fbcCookie);
  if (fromCookie !== undefined) return fromCookie;
  const at =
    input.fbclidAtMs !== undefined &&
    Number.isSafeInteger(input.fbclidAtMs) &&
    input.fbclidAtMs > 0 &&
    input.fbclidAtMs <= input.nowMs
      ? input.fbclidAtMs
      : input.nowMs;
  return fbcFromFbclid(input.fbclid, at);
}

export function buildBookingConfig(input: BookingConfigInput): Record<string, string> {
  const config: Record<string, string> = { [`metadata[${BOOKING_SOURCE_KEY}]`]: BOOKING_SOURCE_VALUE };
  const attribution = sanitizeAttribution(input.attribution);
  for (const key of ATTRIBUTION_KEYS) {
    if (key === "lang") continue;
    const value = attribution[key];
    if (value !== undefined) config[`metadata[${key}]`] = value;
  }
  const lang = typeof input.lang === "string" && LANG_PATTERN.test(input.lang) ? input.lang : attribution.lang;
  if (lang !== undefined) config["metadata[lang]"] = lang;
  if (isAudience(input.audience)) config["metadata[audience]"] = input.audience;
  if (isPageType(input.pageType)) config["metadata[page_type]"] = input.pageType;
  if (input.blocked) {
    config["metadata[tracking_blocked]"] = "1";
  } else {
    const fbp = validFbCookie(input.fbp);
    const fbc = validFbCookie(input.fbc);
    if (fbp !== undefined) config["metadata[fbp]"] = fbp;
    if (fbc !== undefined) config["metadata[fbc]"] = fbc;
    const userAgent = sanitizeUserAgent(input.userAgent);
    if (userAgent !== undefined) config["metadata[client_ua]"] = userAgent;
  }
  return config;
}

type MetadataAttribution = {
  attribution: Attribution;
  lang: string | undefined;
  blocked: boolean;
  fbp: string | undefined;
  fbc: string | undefined;
  userAgent: string | undefined;
  audience?: Audience;
  pageType?: PageType;
};

export function readOwn(record: Record<string, unknown>, key: string): unknown {
  try {
    return Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;
  } catch {
    return undefined;
  }
}

export function attributionFromMetadata(metadata: unknown): MetadataAttribution {
  const empty: MetadataAttribution = {
    attribution: {},
    lang: undefined,
    blocked: false,
    fbp: undefined,
    fbc: undefined,
    userAgent: undefined,
  };
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return empty;
  const record = metadata as Record<string, unknown>;
  const raw: Record<string, unknown> = {};
  for (const key of ATTRIBUTION_KEYS) {
    if (key === "lang") continue;
    raw[key] = readOwn(record, key);
  }
  const attribution = sanitizeAttribution(raw);
  const langValue = readOwn(record, "lang");
  const lang = typeof langValue === "string" && LANG_PATTERN.test(langValue) ? langValue : undefined;
  const blocked = readOwn(record, "tracking_blocked") === "1";
  const audience = readOwn(record, "audience");
  const pageType = readOwn(record, "page_type");
  return {
    attribution,
    lang,
    blocked,
    fbp: blocked ? undefined : validFbCookie(readOwn(record, "fbp")),
    fbc: blocked ? undefined : validFbCookie(readOwn(record, "fbc")),
    userAgent: blocked ? undefined : sanitizeUserAgent(readOwn(record, "client_ua")),
    ...(isAudience(audience) ? { audience } : {}),
    ...(isPageType(pageType) ? { pageType } : {}),
  };
}
