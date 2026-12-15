import { verifyCalSignature } from "./signature.ts";
import { isConfirmedBookingStatus, scheduleEventId } from "./event-id.ts";
import { BOOKING_SOURCE_KEY, BOOKING_SOURCE_VALUE, attributionFromMetadata, readOwn } from "./metadata.ts";
import type { Attribution } from "./attribution.ts";
import type { Audience } from "../tracking/audience.ts";
import type { PageType } from "../tracking/page-context.ts";

export type ScheduleEvent = {
  eventId: string;
  email: string | undefined;
  attribution: Attribution;
  lang: string | undefined;
  blocked: boolean;
  fbp: string | undefined;
  fbc: string | undefined;
  userAgent: string | undefined;
  audience: Audience | undefined;
  pageType: PageType | undefined;
};

export type CalWebhookResult =
  | { kind: "reject"; status: 401 | 503 | 400; reason: string }
  | { kind: "ignored" }
  | { kind: "schedule"; event: ScheduleEvent };

const MAX_EMAIL_LENGTH = 254;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function firstAttendeeEmail(attendees: unknown): string | undefined {
  if (!Array.isArray(attendees) || attendees.length === 0) return undefined;
  const first: unknown = attendees[0];
  if (!isRecord(first)) return undefined;
  const email = first.email;
  if (typeof email !== "string") return undefined;
  const trimmed = email.trim();
  if (!trimmed.includes("@") || trimmed.length > MAX_EMAIL_LENGTH) return undefined;
  return trimmed;
}

export function evaluateCalWebhook(input: {
  secret: string | null | undefined;
  signatureHeader: string | null | undefined;
  rawBody: string;
}): CalWebhookResult {
  const { secret, signatureHeader, rawBody } = input;
  if (typeof secret !== "string" || secret.length === 0) {
    return { kind: "reject", status: 503, reason: "not configured" };
  }
  if (!verifyCalSignature(rawBody, signatureHeader, secret)) {
    return { kind: "reject", status: 401, reason: "invalid signature" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return { kind: "reject", status: 400, reason: "invalid json" };
  }
  if (!isRecord(parsed)) return { kind: "reject", status: 400, reason: "invalid json" };

  // A booking that needs host approval arrives as BOOKING_REQUESTED/PENDING, then again as BOOKING_CREATED/ACCEPTED
  // (same uid) once accepted. Instant bookings arrive as CREATED/ACCEPTED.
  const trigger = parsed.triggerEvent;
  if (trigger !== "BOOKING_CREATED" && trigger !== "BOOKING_CONFIRMED") return { kind: "ignored" };

  const payload = isRecord(parsed.payload) ? parsed.payload : undefined;
  if (!payload || !isConfirmedBookingStatus(payload.status)) return { kind: "ignored" };

  const metadataRecord = isRecord(payload.metadata) ? payload.metadata : undefined;
  if (!metadataRecord || readOwn(metadataRecord, BOOKING_SOURCE_KEY) !== BOOKING_SOURCE_VALUE) {
    return { kind: "ignored" };
  }

  const eventId = payload ? scheduleEventId(payload.uid) : undefined;
  if (!payload || !eventId) return { kind: "reject", status: 400, reason: "invalid booking uid" };

  const meta = attributionFromMetadata(payload.metadata);
  return {
    kind: "schedule",
    event: {
      eventId,
      email: firstAttendeeEmail(payload.attendees),
      attribution: meta.attribution,
      lang: meta.lang,
      blocked: meta.blocked,
      fbp: meta.fbp,
      fbc: meta.fbc,
      userAgent: meta.userAgent,
      audience: meta.audience,
      pageType: meta.pageType,
    },
  };
}

export function planScheduleEvents(input: {
  blocked: boolean;
  hasEmail: boolean;
  hasUserAgent: boolean;
  pixelId: string | null | undefined;
  capiToken: string | null | undefined;
  posthogKey: string | null | undefined;
}): { capi: boolean; posthog: boolean } {
  // Meta requires client_user_agent for website events, so without it CAPI is skipped rather than sent invalid.
  const capi =
    !!input.pixelId && !!input.capiToken && !input.blocked && input.hasEmail && input.hasUserAgent;
  const posthog = !!input.posthogKey;
  return { capi, posthog };
}
