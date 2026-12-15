import { createHash } from "node:crypto";

// No client IP: booking webhooks come from cal.com's servers, not the visitor's browser. The visitor's user agent is
// captured in the browser at click time and sent plain, since Meta requires client_user_agent for website events.

export const POSTHOG_UUID_NAMESPACE = "5d0c6a1e-7b3f-4e92-9a48-2f6c1d8b0e57";

export function uuidV5(name: string, namespace: string): string {
  const nsHex = namespace.replace(/-/g, "");
  if (!/^[0-9a-fA-F]{32}$/.test(nsHex)) throw new Error("invalid namespace uuid");
  const hash = createHash("sha1")
    .update(Buffer.from(nsHex, "hex"))
    .update(name, "utf8")
    .digest();
  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function sha256Normalized(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase(), "utf8").digest("hex");
}

export type CapiUserData = {
  em?: string[];
  fbp?: string;
  fbc?: string;
  client_user_agent?: string;
};

export type CapiCustomData = Record<string, string>;

export type CapiEvent = {
  event_name: string;
  event_time: number;
  event_id: string;
  event_source_url?: string;
  action_source: "website";
  user_data: CapiUserData;
  custom_data?: CapiCustomData;
};

export type CapiPayload = {
  data: CapiEvent[];
  test_event_code?: string;
};

function compactCustomData(data: Record<string, string | undefined> | undefined): CapiCustomData | undefined {
  const entries = Object.entries(data ?? {}).filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== "");
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export function buildCapiPayload(input: {
  eventName: string;
  eventId: string;
  eventTimeSeconds: number;
  eventSourceUrl?: string;
  email?: string;
  fbp?: string;
  fbc?: string;
  userAgent?: string;
  customData?: Record<string, string | undefined>;
  testEventCode?: string;
}): CapiPayload {
  const userData: CapiUserData = {};
  if (input.email) userData.em = [sha256Normalized(input.email)];
  if (input.fbp) userData.fbp = input.fbp;
  if (input.fbc) userData.fbc = input.fbc;
  if (input.userAgent) userData.client_user_agent = input.userAgent;

  const event: CapiEvent = {
    event_name: input.eventName,
    event_time: Math.floor(input.eventTimeSeconds),
    event_id: input.eventId,
    action_source: "website",
    user_data: userData,
  };
  if (input.eventSourceUrl) event.event_source_url = input.eventSourceUrl;
  const customData = compactCustomData(input.customData);
  if (customData) event.custom_data = customData;

  const payload: CapiPayload = { data: [event] };
  if (input.testEventCode) payload.test_event_code = input.testEventCode;
  return payload;
}

export type PostHogCapture = {
  api_key: string;
  event: string;
  distinct_id: string;
  uuid: string;
  properties: Record<string, unknown>;
};

export function buildPostHogCapture(input: {
  apiKey: string;
  distinctId: string;
  eventName: string;
  eventId: string;
  properties?: Record<string, unknown>;
}): PostHogCapture {
  const properties: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input.properties ?? {})) {
    if (value !== undefined) properties[key] = value;
  }
  properties.event_id = input.eventId;
  properties.$process_person_profile = false;
  return {
    api_key: input.apiKey,
    event: input.eventName,
    distinct_id: input.distinctId,
    // Deterministic per booking so a redelivered webhook dedupes in PostHog.
    uuid: uuidV5(input.eventId, POSTHOG_UUID_NAMESPACE),
    properties,
  };
}
