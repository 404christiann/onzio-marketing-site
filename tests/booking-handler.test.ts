import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { MAX_BODY_SIZE, handleCalWebhookRequest } from "../src/lib/booking/handler.ts";
import type { CalWebhookDeps } from "../src/lib/booking/handler.ts";
import type { CapiPayload, PostHogCapture } from "../src/lib/booking/capi.ts";

const secret = "whsec-handler-test";
const UA = "Mozilla/5.0 (X11; Linux x86_64) HandlerTest";

const fullEnv = {
  CAL_WEBHOOK_SECRET: secret,
  NEXT_PUBLIC_META_PIXEL_ID: "123456",
  META_CAPI_ACCESS_TOKEN: "capi-token",
  META_CAPI_TEST_EVENT_CODE: "TEST1",
  NEXT_PUBLIC_POSTHOG_KEY: "phc_test",
  NEXT_PUBLIC_POSTHOG_HOST: "https://ph.example.test/",
  NEXT_PUBLIC_SITE_URL: "https://site.example.test/",
};

function sign(raw: string, key: string = secret): string {
  return createHmac("sha256", key).update(raw, "utf8").digest("hex");
}

function bookingBody(overrides: Record<string, unknown> = {}, trigger = "BOOKING_CREATED"): string {
  return JSON.stringify({
    triggerEvent: trigger,
    payload: {
      uid: "bk_7Hq2LmN9pQ",
      status: "ACCEPTED",
      attendees: [{ email: "Coach@Example.com", name: "Pat Coach" }],
      metadata: {
        onzio_src: "site_button",
        client_ua: UA,
        utm_source: "facebook",
        lang: "en",
        fbp: "fb.1.1700000000000.123456789",
      },
      ...overrides,
    },
  });
}

function signedRequest(raw: string, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/cal-webhook", {
    method: "POST",
    body: raw,
    headers: { "x-cal-signature-256": sign(raw), ...headers },
  });
}

function makeDeps(overrides: Partial<CalWebhookDeps> = {}) {
  const calls = {
    capi: [] as Array<{ payload: CapiPayload; options: { pixelId: string; token: string } }>,
    posthog: [] as Array<{ body: PostHogCapture; host: string }>,
    scheduled: [] as Array<() => Promise<void>>,
  };
  const deps: CalWebhookDeps = {
    env: fullEnv,
    scheduleAfter: (fn) => {
      calls.scheduled.push(fn);
    },
    sendCapi: async (payload, options) => {
      calls.capi.push({ payload, options });
    },
    sendPostHog: async (body, host) => {
      calls.posthog.push({ body, host });
    },
    ...overrides,
  };
  return { deps, calls };
}

async function bodyOf(response: Response): Promise<unknown> {
  return response.json();
}

test("413 when content-length is over the cap", async () => {
  const raw = bookingBody();
  const { deps, calls } = makeDeps();
  const response = await handleCalWebhookRequest(
    signedRequest(raw, { "content-length": String(MAX_BODY_SIZE + 1) }),
    deps,
  );
  assert.equal(response.status, 413);
  assert.deepEqual(await bodyOf(response), { ok: false });
  assert.equal(calls.scheduled.length, 0);
});

test("413 when the streamed body exceeds the cap in bytes", async () => {
  const encoder = new TextEncoder();
  const chunk = encoder.encode("€".repeat(10_000)); // 30,000 bytes, 10,000 chars
  let pulled = 0;
  const total = 50;
  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (pulled >= total) {
          controller.close();
          return;
        }
        pulled += 1;
        controller.enqueue(chunk);
      },
    },
    { highWaterMark: 0 },
  );
  const request = new Request("http://localhost/api/cal-webhook", {
    method: "POST",
    body: stream,
    headers: { "x-cal-signature-256": "0".repeat(64) },
    duplex: "half",
  } as RequestInit);
  const { deps } = makeDeps();
  const response = await handleCalWebhookRequest(request, deps);
  assert.equal(response.status, 413);
  assert.ok(pulled < total, `pulled ${pulled} of ${total}`);
});

test("401 on a bad signature", async () => {
  const raw = bookingBody();
  const request = new Request("http://localhost/api/cal-webhook", {
    method: "POST",
    body: raw,
    headers: { "x-cal-signature-256": sign(raw, "wrong") },
  });
  const { deps, calls } = makeDeps();
  const response = await handleCalWebhookRequest(request, deps);
  assert.equal(response.status, 401);
  assert.deepEqual(await bodyOf(response), { ok: false });
  assert.equal(calls.scheduled.length, 0);
});

test("503 when the webhook secret is unset", async () => {
  const raw = bookingBody();
  const { deps } = makeDeps({ env: { ...fullEnv, CAL_WEBHOOK_SECRET: undefined } });
  const response = await handleCalWebhookRequest(signedRequest(raw), deps);
  assert.equal(response.status, 503);
});

test("200 ignored for non-schedule events", async () => {
  const { deps, calls } = makeDeps();
  for (const raw of [
    bookingBody({}, "BOOKING_CANCELLED"),
    bookingBody({ status: "PENDING" }),
    bookingBody({ metadata: { utm_source: "x" } }),
  ]) {
    const response = await handleCalWebhookRequest(signedRequest(raw), deps);
    assert.equal(response.status, 200);
    assert.deepEqual(await bodyOf(response), { ok: true, ignored: true });
  }
  assert.equal(calls.scheduled.length, 0);
});

test("accepted booking responds 200 and hands both sends to scheduleAfter", async () => {
  const { deps, calls } = makeDeps();
  const response = await handleCalWebhookRequest(signedRequest(bookingBody()), deps);
  assert.equal(response.status, 200);
  assert.deepEqual(await bodyOf(response), { ok: true });
  assert.equal(response.headers.get("cache-control"), "no-store");

  assert.equal(calls.scheduled.length, 1);
  assert.equal(calls.capi.length, 0);
  assert.equal(calls.posthog.length, 0);
  await calls.scheduled[0]();

  assert.equal(calls.capi.length, 1);
  const [capiCall] = calls.capi;
  assert.deepEqual(capiCall.options, { pixelId: "123456", token: "capi-token" });
  assert.equal(capiCall.payload.test_event_code, "TEST1");
  const [event] = capiCall.payload.data;
  assert.equal(event.event_id, "schedule_bk_7Hq2LmN9pQ");
  assert.equal(event.event_name, "Schedule");
  assert.equal(event.event_source_url, "https://site.example.test/");
  assert.equal(event.user_data.client_user_agent, UA);
  assert.equal(event.user_data.em?.length, 1);
  assert.equal(JSON.stringify(capiCall.payload).includes("coach@example.com"), false);

  assert.equal(calls.posthog.length, 1);
  const [posthogCall] = calls.posthog;
  assert.equal(posthogCall.host, "https://ph.example.test/");
  assert.equal(posthogCall.body.api_key, "phc_test");
  assert.match(posthogCall.body.uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(posthogCall.body.properties.event_id, "schedule_bk_7Hq2LmN9pQ");
  const phJson = JSON.stringify(posthogCall.body);
  assert.equal(phJson.includes(UA), false);
  assert.equal(phJson.toLowerCase().includes("coach@example.com"), false);
});

test("a booking without a user agent skips CAPI but still sends PostHog", async () => {
  const raw = bookingBody({ metadata: { onzio_src: "site_button", utm_source: "facebook" } });
  const { deps, calls } = makeDeps();
  const response = await handleCalWebhookRequest(signedRequest(raw), deps);
  assert.equal(response.status, 200);
  await calls.scheduled[0]();
  assert.equal(calls.capi.length, 0);
  assert.equal(calls.posthog.length, 1);
});

test("a sender that throws still yields 200", async () => {
  const { deps, calls } = makeDeps({
    sendCapi: async () => {
      throw new Error("capi down");
    },
    sendPostHog: async () => {
      throw new Error("posthog down");
    },
    scheduleAfter: async (fn) => {
      calls.scheduled.push(fn);
      await fn();
    },
  });
  const response = await handleCalWebhookRequest(signedRequest(bookingBody()), deps);
  assert.equal(response.status, 200);
  assert.deepEqual(await bodyOf(response), { ok: true });
});

test("when scheduleAfter throws, the sends are awaited before responding", async () => {
  const { deps, calls } = makeDeps({
    scheduleAfter: () => {
      throw new Error("after() unavailable");
    },
  });
  const response = await handleCalWebhookRequest(signedRequest(bookingBody()), deps);
  assert.equal(response.status, 200);
  assert.equal(calls.capi.length, 1);
  assert.equal(calls.posthog.length, 1);
});

test("with the tracking env unset nothing is scheduled", async () => {
  const { deps, calls } = makeDeps({ env: { CAL_WEBHOOK_SECRET: secret } });
  const response = await handleCalWebhookRequest(signedRequest(bookingBody()), deps);
  assert.equal(response.status, 200);
  assert.deepEqual(await bodyOf(response), { ok: true });
  assert.equal(calls.scheduled.length, 0);
  assert.equal(calls.capi.length, 0);
  assert.equal(calls.posthog.length, 0);
});

test("only PostHog is scheduled when the CAPI env is unset", async () => {
  const { deps, calls } = makeDeps({
    env: { CAL_WEBHOOK_SECRET: secret, NEXT_PUBLIC_POSTHOG_KEY: "phc_test" },
  });
  await handleCalWebhookRequest(signedRequest(bookingBody()), deps);
  assert.equal(calls.scheduled.length, 1);
  await calls.scheduled[0]();
  assert.equal(calls.capi.length, 0);
  assert.equal(calls.posthog.length, 1);
  assert.equal(calls.posthog[0].host, "https://us.i.posthog.com");
});

function metadataBody(metadata: Record<string, unknown>): string {
  return bookingBody({ metadata: { onzio_src: "site_button", client_ua: UA, ...metadata } });
}

test("the server Schedule carries audience, page_type and lang to CAPI custom_data and PostHog", async () => {
  const { deps, calls } = makeDeps();
  const raw = metadataBody({ lang: "es", audience: "league", page_type: "leagues", utm_source: "facebook" });
  await handleCalWebhookRequest(signedRequest(raw), deps);
  await calls.scheduled[0]();

  assert.equal(calls.capi.length, 1);
  assert.deepEqual(calls.capi[0].payload.data[0].custom_data, { audience: "league", page_type: "leagues", lang: "es" });

  const { properties } = calls.posthog[0].body;
  assert.equal(properties.audience, "league");
  assert.equal(properties.page_type, "leagues");
  assert.equal(properties.lang, "es");
  assert.equal(properties.utm_source, "facebook");
  assert.equal(properties.source, "cal_webhook");
});

test("the server Schedule drops junk audience and page_type instead of forwarding them", async () => {
  const { deps, calls } = makeDeps();
  const raw = metadataBody({ lang: "en", audience: "everyone", page_type: "<script>alert(1)</script>" });
  await handleCalWebhookRequest(signedRequest(raw), deps);
  await calls.scheduled[0]();

  assert.deepEqual(calls.capi[0].payload.data[0].custom_data, { lang: "en" });
  assert.equal("audience" in calls.posthog[0].body.properties, false);
  assert.equal("page_type" in calls.posthog[0].body.properties, false);
  assert.equal(JSON.stringify(calls.capi[0].payload).includes("script"), false);
});

test("a blocked booking still sends no CAPI with the new props, and PostHog keeps them", async () => {
  const { deps, calls } = makeDeps();
  const raw = metadataBody({ tracking_blocked: "1", lang: "en", audience: "team", page_type: "teams" });
  await handleCalWebhookRequest(signedRequest(raw), deps);
  await calls.scheduled[0]();

  assert.equal(calls.capi.length, 0);
  assert.equal(calls.posthog.length, 1);
  assert.equal(calls.posthog[0].body.properties.audience, "team");
  assert.equal(calls.posthog[0].body.properties.page_type, "teams");
});
