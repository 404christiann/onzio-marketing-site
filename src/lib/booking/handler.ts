import { evaluateCalWebhook, planScheduleEvents } from "./webhook.ts";
import type { ScheduleEvent } from "./webhook.ts";
import { buildCapiPayload, buildPostHogCapture } from "./capi.ts";
import type { CapiPayload, PostHogCapture } from "./capi.ts";
import { readBodyCapped } from "./body.ts";

export const MAX_BODY_SIZE = 100_000;
const DEFAULT_SITE_URL = "https://onziofutbol.com";
const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

export type CalWebhookDeps = {
  env: Record<string, string | undefined>;
  scheduleAfter(fn: () => Promise<void>): void | Promise<void>;
  sendCapi(payload: CapiPayload, options: { pixelId: string; token: string }): Promise<void>;
  sendPostHog(body: PostHogCapture, host: string): Promise<void>;
};

function json(body: Record<string, boolean>, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function buildSends(event: ScheduleEvent, deps: CalWebhookDeps): Array<() => Promise<void>> {
  const { env } = deps;
  const pixelId = env.NEXT_PUBLIC_META_PIXEL_ID;
  const capiToken = env.META_CAPI_ACCESS_TOKEN;
  const posthogKey = env.NEXT_PUBLIC_POSTHOG_KEY;
  const plan = planScheduleEvents({
    blocked: event.blocked,
    hasEmail: event.email !== undefined,
    hasUserAgent: event.userAgent !== undefined,
    pixelId,
    capiToken,
    posthogKey,
  });

  const props = { audience: event.audience, page_type: event.pageType, lang: event.lang };
  const sends: Array<() => Promise<void>> = [];

  if (plan.capi && pixelId && capiToken) {
    const siteUrl = (env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
    const payload = buildCapiPayload({
      eventName: "Schedule",
      eventId: event.eventId,
      eventTimeSeconds: Math.floor(Date.now() / 1000),
      eventSourceUrl: `${siteUrl}/`,
      email: event.email,
      fbp: event.fbp,
      fbc: event.fbc,
      userAgent: event.userAgent,
      customData: props,
      testEventCode: env.META_CAPI_TEST_EVENT_CODE || undefined,
    });
    sends.push(() => deps.sendCapi(payload, { pixelId, token: capiToken }));
  }

  if (plan.posthog && posthogKey) {
    const host = env.NEXT_PUBLIC_POSTHOG_HOST || DEFAULT_POSTHOG_HOST;
    const capture = buildPostHogCapture({
      apiKey: posthogKey,
      distinctId: event.eventId,
      eventName: "Schedule",
      eventId: event.eventId,
      properties: { ...props, ...event.attribution, source: "cal_webhook" },
    });
    sends.push(() => deps.sendPostHog(capture, host));
  }

  return sends;
}

async function runSends(sends: Array<() => Promise<void>>): Promise<void> {
  await Promise.allSettled(
    sends.map(async (send) => {
      try {
        await send();
      } catch {
        // Senders already swallow errors; this is a second guard.
      }
    }),
  );
}

export async function handleCalWebhookRequest(request: Request, deps: CalWebhookDeps): Promise<Response> {
  const body = await readBodyCapped(request, MAX_BODY_SIZE);
  if (!body.ok) return json({ ok: false }, body.reason === "too_large" ? 413 : 400);

  const result = evaluateCalWebhook({
    secret: deps.env.CAL_WEBHOOK_SECRET,
    signatureHeader: request.headers.get("x-cal-signature-256"),
    rawBody: body.text,
  });

  if (result.kind === "reject") return json({ ok: false }, result.status);
  if (result.kind === "ignored") return json({ ok: true, ignored: true });

  let sends: Array<() => Promise<void>> = [];
  try {
    sends = buildSends(result.event, deps);
  } catch {
    sends = [];
  }

  if (sends.length > 0) {
    let started = false;
    const run = (): Promise<void> => {
      started = true;
      return runSends(sends);
    };
    try {
      await deps.scheduleAfter(run);
    } catch {
      if (!started) await run();
    }
  }

  return json({ ok: true });
}
