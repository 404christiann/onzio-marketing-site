import { buildCapiUrl } from "./capi.ts";
import type { CapiPayload, PostHogCaptureBody } from "./capi.ts";

const SEND_TIMEOUT_MS = 2000;

export async function sendCapi(payload: CapiPayload, config: { pixelId: string; token: string }): Promise<void> {
  try {
    const url = buildCapiUrl(config.pixelId, config.token);
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) console.error("CAPI send failed");
  } catch {
    console.error("CAPI send failed");
  }
}

export async function sendPostHog(body: PostHogCaptureBody, host: string): Promise<void> {
  try {
    const response = await fetch(`${host.replace(/\/+$/, "")}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) console.error("PostHog send failed");
  } catch {
    console.error("PostHog send failed");
  }
}
