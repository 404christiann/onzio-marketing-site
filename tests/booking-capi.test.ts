import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  POSTHOG_UUID_NAMESPACE,
  buildCapiPayload,
  buildPostHogCapture,
  sha256Normalized,
  uuidV5,
} from "../src/lib/booking/capi.ts";

const UUID_V5_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const expectedHash = createHash("sha256").update("coach@example.com").digest("hex");

test("sha256Normalized trims and lowercases before hashing", () => {
  assert.equal(sha256Normalized("  Coach@Example.COM "), expectedHash);
  assert.equal(sha256Normalized("coach@example.com"), expectedHash);
});

test("buildCapiPayload hashes the email and carries the event id", () => {
  const payload = buildCapiPayload({
    eventName: "Schedule",
    eventId: "schedule_bk_7Hq2LmN9pQ",
    eventTimeSeconds: 1765188000,
    eventSourceUrl: "https://onziofutbol.com/",
    email: " Coach@Example.com ",
    fbp: "fb.1.1700000000000.123",
    fbc: "fb.1.1700000000000.IwAR1",
  });
  assert.deepEqual(payload, {
    data: [
      {
        event_name: "Schedule",
        event_time: 1765188000,
        event_id: "schedule_bk_7Hq2LmN9pQ",
        event_source_url: "https://onziofutbol.com/",
        action_source: "website",
        user_data: {
          em: [expectedHash],
          fbp: "fb.1.1700000000000.123",
          fbc: "fb.1.1700000000000.IwAR1",
        },
      },
    ],
  });
  const json = JSON.stringify(payload).toLowerCase();
  assert.equal(json.includes("coach@example.com"), false);
  assert.equal(json.includes("@"), false);
});

test("test_event_code is only present when set", () => {
  const base = { eventName: "Schedule", eventId: "schedule_abcdef", eventTimeSeconds: 1, email: "a@b.co" };
  assert.equal("test_event_code" in buildCapiPayload(base), false);
  assert.equal("test_event_code" in buildCapiPayload({ ...base, testEventCode: "" }), false);
  assert.equal(buildCapiPayload({ ...base, testEventCode: "TEST123" }).test_event_code, "TEST123");
});

test("client_user_agent is sent plain and only when provided", () => {
  const ua = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36";
  const base = { eventName: "Schedule", eventId: "schedule_abcdef", eventTimeSeconds: 1, email: "a@b.co" };
  const [withUa] = buildCapiPayload({ ...base, userAgent: ua }).data;
  assert.equal(withUa.user_data.client_user_agent, ua);
  assert.equal(withUa.user_data.em?.length, 1);
  const [without] = buildCapiPayload(base).data;
  assert.equal("client_user_agent" in without.user_data, false);
  const [empty] = buildCapiPayload({ ...base, userAgent: "" }).data;
  assert.equal("client_user_agent" in empty.user_data, false);
});

test("omits undefined fields and never sends client IP", () => {
  const payload = buildCapiPayload({ eventName: "Schedule", eventId: "schedule_abcdef", eventTimeSeconds: 1.9 });
  const [event] = payload.data;
  assert.equal(event.event_time, 1);
  assert.equal("event_source_url" in event, false);
  assert.deepEqual(event.user_data, {});
  const json = JSON.stringify(payload);
  for (const field of ["client_ip_address", "client_user_agent", "user_agent"]) {
    assert.equal(json.includes(field), false, field);
  }
  assert.equal(json.includes("undefined"), false);
});

test("buildPostHogCapture is anonymous and carries the event id", () => {
  const capture = buildPostHogCapture({
    apiKey: "phc_test",
    distinctId: "schedule_abcdef",
    eventName: "Schedule",
    eventId: "schedule_abcdef",
    properties: { lang: "en", utm_source: "facebook", source: "cal_webhook", skipped: undefined },
  });
  assert.deepEqual(capture, {
    api_key: "phc_test",
    event: "Schedule",
    distinct_id: "schedule_abcdef",
    uuid: uuidV5("schedule_abcdef", POSTHOG_UUID_NAMESPACE),
    properties: {
      lang: "en",
      utm_source: "facebook",
      source: "cal_webhook",
      event_id: "schedule_abcdef",
      $process_person_profile: false,
    },
  });
});

test("uuidV5 matches the RFC 4122 / python uuid5 known vector", () => {
  assert.equal(uuidV5("www.example.com", "6ba7b810-9dad-11d1-80b4-00c04fd430c8"), "2ed6657d-e927-568b-95e1-2665a8aea6a2");
});

test("uuidV5 rejects a malformed namespace", () => {
  assert.throws(() => uuidV5("x", "not-a-uuid"));
});

test("PostHog uuid is stable per booking, differs per uid and is a v5 uuid", () => {
  const capture = (eventId: string) =>
    buildPostHogCapture({ apiKey: "phc_test", distinctId: eventId, eventName: "Schedule", eventId });
  const a1 = capture("schedule_bk_aaaaaa").uuid;
  const a2 = capture("schedule_bk_aaaaaa").uuid;
  const b = capture("schedule_bk_bbbbbb").uuid;
  assert.equal(a1, a2);
  assert.notEqual(a1, b);
  assert.match(a1, UUID_V5_PATTERN);
  assert.match(b, UUID_V5_PATTERN);
  assert.match(POSTHOG_UUID_NAMESPACE, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
});

test("custom_data is added only when there is something to send", () => {
  const base = { eventName: "Schedule", eventId: "schedule_abcdef", eventTimeSeconds: 1, email: "a@b.co" };
  const [withData] = buildCapiPayload({ ...base, customData: { audience: "league", page_type: "leagues", lang: "es" } }).data;
  assert.deepEqual(withData.custom_data, { audience: "league", page_type: "leagues", lang: "es" });

  const [dropsEmpty] = buildCapiPayload({ ...base, customData: { audience: "team", page_type: undefined, lang: "" } }).data;
  assert.deepEqual(dropsEmpty.custom_data, { audience: "team" });

  for (const customData of [undefined, {}, { audience: undefined }]) {
    assert.equal("custom_data" in buildCapiPayload({ ...base, customData }).data[0], false);
  }
});
