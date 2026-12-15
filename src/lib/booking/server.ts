import type { CapiPayload, PostHogCapture } from "./capi.ts";

// Meta's URL carries the access token, so failures are logged with fixed strings only: never the URL, the token or
// the body.

const SEND_TIMEOUT_MS = 2000;

export const GRAPH_API_VERSION = "v27.0";

export function buildCapiUrl(pixelId: string, token: string): string {
  return `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`;
}

export async function sendCapi(
  payload: CapiPayload,
  options: { pixelId: string; token: string },
): Promise<void> {
  try {
    const url = buildCapiUrl(options.pixelId, options.token);
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (!response.ok) console.error("CAPI send failed");
  } catch {
    console.error("CAPI send failed");
  }
}

export async function sendPostHog(body: PostHogCapture, host: string): Promise<void> {
  try {
    const base = host.replace(/\/+$/, "");
    const response = await fetch(`${base}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (!response.ok) console.error("PostHog send failed");
  } catch {
    console.error("PostHog send failed");
  }
}
