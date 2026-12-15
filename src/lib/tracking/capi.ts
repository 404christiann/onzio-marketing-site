import { createHash } from "node:crypto";

export function sha256Normalized(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

export function fbcFromFbclid(fbclid: string, captureMs: number): string {
  return `fb.1.${captureMs}.${fbclid}`;
}

/** Meta hashes phones as digits only, with the country code; 10 digits get the US code. */
export function normalizePhone(raw: string): string | undefined {
  if (typeof raw !== "string") return undefined;
  const hasPlus = raw.trim().startsWith("+");
  let digits = raw.replace(/\D/g, "");
  if (!hasPlus) digits = digits.replace(/^0+/, "");
  if (digits.length < 10 || digits.length > 15) return undefined;
  if (digits.length === 10 && !hasPlus) return `1${digits}`;
  return digits;
}

export const GRAPH_API_VERSION = "v27.0";

export function buildCapiUrl(pixelId: string, token: string): string {
  return `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`;
}

type CapiPayloadInput = {
  eventName: string;
  eventId: string;
  eventTimeSeconds: number;
  eventSourceUrl?: string;
  email?: string;
  phone?: string;
  clientIp?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
  customData?: Record<string, string | undefined>;
  testEventCode?: string;
};

export type CapiCustomData = Record<string, string>;

export type CapiUserData = {
  em?: string[];
  ph?: string[];
  client_ip_address?: string;
  client_user_agent?: string;
  fbp?: string;
  fbc?: string;
};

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

function present(value: string | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function compactCustomData(data: Record<string, string | undefined> | undefined): CapiCustomData | undefined {
  const entries = Object.entries(data ?? {}).filter((entry): entry is [string, string] => present(entry[1]));
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export function buildCapiPayload(input: CapiPayloadInput): CapiPayload {
  const userData: CapiUserData = {};
  if (present(input.email)) userData.em = [sha256Normalized(input.email)];
  if (present(input.phone)) {
    const phone = normalizePhone(input.phone);
    if (phone) userData.ph = [sha256Normalized(phone)];
  }
  if (present(input.clientIp)) userData.client_ip_address = input.clientIp.trim();
  if (present(input.userAgent)) userData.client_user_agent = input.userAgent;
  if (present(input.fbp)) userData.fbp = input.fbp;
  if (present(input.fbc)) userData.fbc = input.fbc;

  const event: CapiEvent = {
    event_name: input.eventName,
    event_time: input.eventTimeSeconds,
    event_id: input.eventId,
    action_source: "website",
    user_data: userData,
  };
  if (present(input.eventSourceUrl)) event.event_source_url = input.eventSourceUrl;
  const customData = compactCustomData(input.customData);
  if (customData) event.custom_data = customData;

  const payload: CapiPayload = { data: [event] };
  if (present(input.testEventCode)) payload.test_event_code = input.testEventCode;
  return payload;
}

export type PostHogCaptureBody = {
  api_key: string;
  event: string;
  distinct_id: string;
  properties: Record<string, unknown>;
};

export function buildPostHogCapture(input: {
  apiKey: string;
  distinctId: string;
  eventName: string;
  eventId: string;
  properties?: Record<string, unknown>;
}): PostHogCaptureBody {
  return {
    api_key: input.apiKey,
    event: input.eventName,
    distinct_id: input.distinctId,
    properties: {
      ...(input.properties ?? {}),
      event_id: input.eventId,
      $process_person_profile: false,
    },
  };
}
