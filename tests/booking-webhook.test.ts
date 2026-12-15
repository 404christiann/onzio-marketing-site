import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { evaluateCalWebhook, planScheduleEvents } from "../src/lib/booking/webhook.ts";
import type { CalWebhookResult, ScheduleEvent } from "../src/lib/booking/webhook.ts";

const secret = "whsec-test-value";

function sign(raw: string, key: string = secret): string {
  return createHmac("sha256", key).update(raw, "utf8").digest("hex");
}

function bookingBody(overrides: Record<string, unknown> = {}, trigger = "BOOKING_CREATED"): string {
  return JSON.stringify({
    triggerEvent: trigger,
    createdAt: "2026-12-08T10:00:00.000Z",
    payload: {
      uid: "bk_7Hq2LmN9pQ",
      status: "ACCEPTED",
      title: "Intro call",
      attendees: [{ email: "Coach@Example.com", name: "Pat Coach", timeZone: "America/Los_Angeles" }],
      metadata: {
        onzio_src: "site_button",
        client_ua: "Mozilla/5.0 (X11; Linux x86_64) Test",
        utm_source: "facebook",
        utm_campaign: " fall\u0007-launch ",
        fbclid: "IwAR123",
        lang: "en",
        fbp: "fb.1.1700000000000.123456789",
        fbc: "fb.1.1700000000000.IwAR123",
        email: "leak@example.com",
        evil: "x",
      },
      ...overrides,
    },
  });
}

function expectSchedule(result: CalWebhookResult): ScheduleEvent {
  if (result.kind !== "schedule") throw new Error(`expected schedule, got ${result.kind}`);
  return result.event;
}

test("secret unset rejects 503 even with a correct signature", () => {
  const rawBody = bookingBody();
  for (const missing of [undefined, null, ""]) {
    const result = evaluateCalWebhook({ secret: missing, signatureHeader: sign(rawBody), rawBody });
    assert.deepEqual(result, { kind: "reject", status: 503, reason: "not configured" });
  }
});

test("missing signature rejects 401", () => {
  const rawBody = bookingBody();
  const result = evaluateCalWebhook({ secret, signatureHeader: null, rawBody });
  assert.equal(result.kind, "reject");
  if (result.kind === "reject") assert.equal(result.status, 401);
});

test("bad signature rejects 401", () => {
  const rawBody = bookingBody();
  const result = evaluateCalWebhook({ secret, signatureHeader: sign(rawBody, "wrong"), rawBody });
  assert.equal(result.kind, "reject");
  if (result.kind === "reject") assert.equal(result.status, 401);
});

test("valid signature with invalid JSON rejects 400", () => {
  for (const rawBody of ["not json", "[1,2,3]", "null", "\"string\""]) {
    const result = evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody });
    assert.equal(result.kind, "reject", rawBody);
    if (result.kind === "reject") assert.equal(result.status, 400);
  }
});

test("other triggers are ignored", () => {
  const rawBody = bookingBody({}, "BOOKING_CANCELLED");
  assert.deepEqual(evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody }), { kind: "ignored" });
});

function evaluate(rawBody: string): CalWebhookResult {
  return evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody });
}

test("ACCEPTED (any case, padded) yields a schedule event", () => {
  for (const status of ["ACCEPTED", "accepted", " Accepted "]) {
    const event = expectSchedule(evaluate(bookingBody({ status })));
    assert.equal(event.eventId, "schedule_bk_7Hq2LmN9pQ");
  }
});

test("BOOKING_CREATED that is not accepted is ignored", () => {
  for (const status of ["PENDING", "REJECTED", "CANCELLED", "AWAITING_HOST", "", undefined, null, 1, ["ACCEPTED"], {}]) {
    assert.deepEqual(evaluate(bookingBody({ status })), { kind: "ignored" }, JSON.stringify(status));
  }
  const noStatus = JSON.parse(bookingBody()) as { payload: Record<string, unknown> };
  delete noStatus.payload.status;
  assert.deepEqual(evaluate(JSON.stringify(noStatus)), { kind: "ignored" });
});

test("requested, rejected, cancelled and rescheduled triggers are ignored even if accepted", () => {
  for (const trigger of ["BOOKING_REQUESTED", "BOOKING_REJECTED", "BOOKING_CANCELLED", "BOOKING_RESCHEDULED", "PING"]) {
    for (const status of ["ACCEPTED", "PENDING"]) {
      assert.deepEqual(evaluate(bookingBody({ status }, trigger)), { kind: "ignored" }, `${trigger}/${status}`);
    }
  }
});

test("BOOKING_CONFIRMED + ACCEPTED matches BOOKING_CREATED's event id; PENDING is ignored", () => {
  const created = expectSchedule(evaluate(bookingBody()));
  const confirmed = expectSchedule(evaluate(bookingBody({}, "BOOKING_CONFIRMED")));
  assert.equal(confirmed.eventId, created.eventId);
  assert.deepEqual(evaluate(bookingBody({ status: "PENDING" }, "BOOKING_CONFIRMED")), { kind: "ignored" });
});

test("bad signature is rejected 401 before any status logic", () => {
  for (const status of ["ACCEPTED", "PENDING"]) {
    const rawBody = bookingBody({ status });
    const result = evaluateCalWebhook({ secret, signatureHeader: sign(rawBody, "wrong"), rawBody });
    assert.equal(result.kind, "reject");
    if (result.kind === "reject") assert.equal(result.status, 401);
  }
});

test("only bookings carrying the site button marker count", () => {
  const withMeta = (metadata: unknown) => bookingBody({ metadata });
  assert.deepEqual(evaluate(withMeta({ utm_source: "x" })), { kind: "ignored" });
  assert.deepEqual(evaluate(withMeta({ onzio_src: "other" })), { kind: "ignored" });
  assert.deepEqual(evaluate(withMeta({ onzio_src: "Site_Button" })), { kind: "ignored" });
  assert.deepEqual(evaluate(withMeta({ onzio_src: ["site_button"] })), { kind: "ignored" });
  assert.deepEqual(evaluate(withMeta(null)), { kind: "ignored" });
  assert.deepEqual(evaluate(withMeta("site_button")), { kind: "ignored" });
  expectSchedule(evaluate(withMeta({ onzio_src: "site_button" })));
  const missingMeta = JSON.parse(bookingBody()) as { payload: Record<string, unknown> };
  delete missingMeta.payload.metadata;
  assert.deepEqual(evaluate(JSON.stringify(missingMeta)), { kind: "ignored" });
});

test("a non-accepted booking is ignored even with a bad uid; an unmarked one too", () => {
  assert.deepEqual(evaluate(bookingBody({ uid: "x", status: "PENDING" })), { kind: "ignored" });
  assert.deepEqual(evaluate(bookingBody({ uid: "x", metadata: {} })), { kind: "ignored" });
});

test("accepted BOOKING_CREATED without a valid uid rejects 400", () => {
  for (const uid of [undefined, "short", "bad uid!", 42]) {
    const rawBody = bookingBody({ uid });
    const result = evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody });
    assert.equal(result.kind, "reject");
    if (result.kind === "reject") assert.equal(result.status, 400);
  }
});

test("valid accepted BOOKING_CREATED yields a schedule event", () => {
  const rawBody = bookingBody();
  const event = expectSchedule(evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody }));
  assert.equal(event.eventId, "schedule_bk_7Hq2LmN9pQ");
  assert.equal(event.email, "Coach@Example.com");
  assert.deepEqual(event.attribution, { utm_source: "facebook", utm_campaign: "fall-launch", fbclid: "IwAR123" });
  assert.equal(event.lang, "en");
  assert.equal(event.blocked, false);
  assert.equal(event.fbp, "fb.1.1700000000000.123456789");
  assert.equal(event.fbc, "fb.1.1700000000000.IwAR123");
  assert.equal(event.userAgent, "Mozilla/5.0 (X11; Linux x86_64) Test");
  assert.equal(JSON.stringify(event.attribution).includes("leak@example.com"), false);
});

test("blocked bookings carry the flag and drop fbp/fbc", () => {
  const rawBody = bookingBody({
    metadata: {
      onzio_src: "site_button",
      tracking_blocked: "1",
      utm_source: "google",
      fbp: "fb.1.1.1",
      fbc: "fb.1.1.2",
      client_ua: "UA",
    },
  });
  const event = expectSchedule(evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody }));
  assert.equal(event.blocked, true);
  assert.equal(event.fbp, undefined);
  assert.equal(event.fbc, undefined);
  assert.equal(event.userAgent, undefined);
  assert.deepEqual(event.attribution, { utm_source: "google" });
});

test("email is only taken from a plausible first attendee", () => {
  const cases: Array<[unknown, string | undefined]> = [
    [[], undefined],
    ["coach@example.com", undefined],
    [[{ email: "no-at-sign" }], undefined],
    [[{ email: `${"a".repeat(250)}@x.io` }], undefined],
    [[{ email: 42 }], undefined],
    [[null, { email: "second@example.com" }], undefined],
    [[{ email: "first@example.com" }, { email: "second@example.com" }], "first@example.com"],
  ];
  for (const [attendees, expected] of cases) {
    const rawBody = bookingBody({ attendees });
    const event = expectSchedule(evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody }));
    assert.equal(event.email, expected);
  }
});

test("planScheduleEvents: env unset sends nothing", () => {
  assert.deepEqual(
    planScheduleEvents({ blocked: false, hasEmail: true, hasUserAgent: true, pixelId: undefined, capiToken: undefined, posthogKey: undefined }),
    { capi: false, posthog: false },
  );
  assert.deepEqual(
    planScheduleEvents({ blocked: false, hasEmail: true, hasUserAgent: true, pixelId: "", capiToken: "", posthogKey: "" }),
    { capi: false, posthog: false },
  );
});

test("planScheduleEvents: all set sends both", () => {
  assert.deepEqual(
    planScheduleEvents({ blocked: false, hasEmail: true, hasUserAgent: true, pixelId: "123", capiToken: "tok", posthogKey: "phc" }),
    { capi: true, posthog: true },
  );
});

test("planScheduleEvents: blocked disables CAPI but not PostHog", () => {
  assert.deepEqual(
    planScheduleEvents({ blocked: true, hasEmail: true, hasUserAgent: true, pixelId: "123", capiToken: "tok", posthogKey: "phc" }),
    { capi: false, posthog: true },
  );
});

test("planScheduleEvents: no email means no CAPI", () => {
  assert.deepEqual(
    planScheduleEvents({ blocked: false, hasEmail: false, hasUserAgent: true, pixelId: "123", capiToken: "tok", posthogKey: "phc" }),
    { capi: false, posthog: true },
  );
});

test("planScheduleEvents: no user agent means no CAPI but PostHog still goes", () => {
  assert.deepEqual(
    planScheduleEvents({ blocked: false, hasEmail: true, hasUserAgent: false, pixelId: "123", capiToken: "tok", posthogKey: "phc" }),
    { capi: false, posthog: true },
  );
});

test("planScheduleEvents: pixel without token means no CAPI", () => {
  assert.deepEqual(
    planScheduleEvents({ blocked: false, hasEmail: true, hasUserAgent: true, pixelId: "123", capiToken: undefined, posthogKey: undefined }),
    { capi: false, posthog: false },
  );
});

test("a booking's audience and page_type come back validated on the schedule event", () => {
  const rawBody = bookingBody({
    metadata: { onzio_src: "site_button", lang: "es", audience: "league", page_type: "leagues", utm_source: "facebook" },
  });
  const event = expectSchedule(evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody }));
  assert.equal(event.audience, "league");
  assert.equal(event.pageType, "leagues");
  assert.equal(event.lang, "es");
  assert.deepEqual(event.attribution, { utm_source: "facebook" });
});

test("a booking from before audience and page_type existed has neither", () => {
  const rawBody = bookingBody();
  const event = expectSchedule(evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody }));
  assert.equal(event.audience, undefined);
  assert.equal(event.pageType, undefined);
});

test("junk audience and page_type in a signed booking are dropped, the booking still schedules", () => {
  const rawBody = bookingBody({ metadata: { onzio_src: "site_button", audience: "everyone", page_type: "<script>" } });
  const event = expectSchedule(evaluateCalWebhook({ secret, signatureHeader: sign(rawBody), rawBody }));
  assert.equal(event.audience, undefined);
  assert.equal(event.pageType, undefined);
});
