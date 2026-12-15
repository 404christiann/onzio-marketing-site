function isSet(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function planBrowserFanout(input: {
  blocked: boolean;
  pixelId?: string;
  posthogKey?: string;
}): { meta: boolean; posthog: boolean } {
  return {
    meta: isSet(input.pixelId) && !input.blocked,
    posthog: isSet(input.posthogKey),
  };
}

const SERVER_OWNED_EVENTS: readonly string[] = ["Lead"];

export function shouldCaptureInPostHogFromBrowser(eventName: string): boolean {
  return !SERVER_OWNED_EVENTS.includes(eventName);
}

export function leadResponseBody(realSend: boolean): { ok: true; sent?: true } {
  return realSend ? { ok: true, sent: true } : { ok: true };
}

export function shouldFireBrowserLead(result: { ok?: boolean; sent?: boolean } | null | undefined): boolean {
  return result?.sent === true;
}

export function planLeadEvents(input: {
  emailSent: boolean;
  blocked: boolean;
  pixelId?: string;
  capiToken?: string;
  posthogKey?: string;
}): { capi: boolean; posthog: boolean } {
  if (!input.emailSent) return { capi: false, posthog: false };
  return {
    capi: isSet(input.pixelId) && isSet(input.capiToken) && !input.blocked,
    posthog: isSet(input.posthogKey),
  };
}
