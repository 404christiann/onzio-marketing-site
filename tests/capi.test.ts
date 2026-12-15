import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  GRAPH_API_VERSION,
  buildCapiPayload,
  buildCapiUrl,
  buildPostHogCapture,
  fbcFromFbclid,
  normalizePhone,
  sha256Normalized,
} from "../src/lib/tracking/capi.ts";

const sha = (value: string) => createHash("sha256").update(value).digest("hex");

const baseInput = {
  eventName: "Lead",
  eventId: "123e4567-e89b-12d3-a456-426614174000",
  eventTimeSeconds: 1_700_000_000,
  eventSourceUrl: "https://onziofutbol.com/",
  email: "  Coach@Example.COM ",
  phone: "(555) 123-4567",
  clientIp: "203.0.113.7",
  userAgent: "Mozilla/5.0",
  fbp: "fb.1.1700000000000.111",
  fbc: "fb.1.1700000000000.abc",
};

test("sha256Normalized trims and lowercases", () => {
  assert.equal(sha256Normalized("  Coach@Example.COM "), sha("coach@example.com"));
});

test("buildCapiPayload hashes email and phone and carries event_id", () => {
  const payload = buildCapiPayload(baseInput);
  assert.equal(payload.data.length, 1);
  const [event] = payload.data;
  assert.equal(event.event_name, "Lead");
  assert.equal(event.event_id, baseInput.eventId);
  assert.equal(event.event_time, 1_700_000_000);
  assert.equal(event.event_source_url, "https://onziofutbol.com/");
  assert.equal(event.action_source, "website");
  assert.deepEqual(event.user_data.em, [sha("coach@example.com")]);
  assert.deepEqual(event.user_data.ph, [sha("15551234567")]);
  assert.equal(event.user_data.client_ip_address, "203.0.113.7");
  assert.equal(event.user_data.client_user_agent, "Mozilla/5.0");
  assert.equal(event.user_data.fbp, baseInput.fbp);
  assert.equal(event.user_data.fbc, baseInput.fbc);
});

test("raw email and phone never appear in the payload", () => {
  const json = JSON.stringify(buildCapiPayload(baseInput)).toLowerCase();
  assert.ok(!json.includes("coach@example.com"));
  assert.ok(!json.includes("example.com"));
  assert.ok(!json.includes("(555) 123-4567"));
  assert.ok(!json.includes("5551234567"));
  assert.ok(!json.includes("123-4567"));
});

test("test_event_code only when set", () => {
  assert.equal("test_event_code" in buildCapiPayload(baseInput), false);
  assert.equal("test_event_code" in buildCapiPayload({ ...baseInput, testEventCode: "" }), false);
  assert.equal(buildCapiPayload({ ...baseInput, testEventCode: "TEST123" }).test_event_code, "TEST123");
});

test("undefined fields are omitted", () => {
  const payload = buildCapiPayload({ eventName: "Lead", eventId: baseInput.eventId, eventTimeSeconds: 1 });
  const [event] = payload.data;
  assert.deepEqual(event.user_data, {});
  assert.equal("event_source_url" in event, false);
  assert.equal(JSON.stringify(payload).includes("undefined"), false);
});

test("fbcFromFbclid uses the capture time, not now", () => {
  const fbc = fbcFromFbclid("abc", 1_000_000_000_000);
  assert.equal(fbc, "fb.1.1000000000000.abc");
  assert.equal(fbc.split(".")[2], "1000000000000");
  assert.notEqual(fbc.split(".")[2], String(Date.now()));
});

test("phone formats normalize to the same US hash", () => {
  for (const raw of ["(555) 123-4567", "5551234567", "+1 555 123 4567", "1-555-123-4567"]) {
    const ph = buildCapiPayload({ ...baseInput, phone: raw }).data[0].user_data.ph;
    assert.deepEqual(ph, [sha("15551234567")], raw);
  }
});

test("international phone keeps its country code", () => {
  const ph = buildCapiPayload({ ...baseInput, phone: "+44 20 7946 0958" }).data[0].user_data.ph;
  assert.deepEqual(ph, [sha("442079460958")]);
});

test("normalizePhone rejects too short and too long", () => {
  assert.equal(normalizePhone("555-1234"), undefined);
  assert.equal(normalizePhone("1234567890123456"), undefined);
  assert.equal("ph" in buildCapiPayload({ ...baseInput, phone: "555-1234" }).data[0].user_data, false);
});

test("CAPI URL uses the single Graph version constant and encodes the token", () => {
  assert.match(GRAPH_API_VERSION, /^v\d+\.0$/);
  const url = buildCapiUrl("123", "a b&c");
  assert.equal(url, `https://graph.facebook.com/${GRAPH_API_VERSION}/123/events?access_token=a%20b%26c`);
});

test("buildPostHogCapture adds event_id and disables person processing", () => {
  const body = buildPostHogCapture({
    apiKey: "phc_key",
    distinctId: "anon-1",
    eventName: "Lead",
    eventId: "event-0001",
    properties: { lang: "en", utm_source: "meta" },
  });
  assert.deepEqual(body, {
    api_key: "phc_key",
    event: "Lead",
    distinct_id: "anon-1",
    properties: { lang: "en", utm_source: "meta", event_id: "event-0001", $process_person_profile: false },
  });
});

test("custom_data is added only when there is something to send", () => {
  const withData = buildCapiPayload({ ...baseInput, customData: { audience: "team", page_type: "teams", lang: "en" } });
  assert.deepEqual(withData.data[0].custom_data, { audience: "team", page_type: "teams", lang: "en" });

  const dropsEmpty = buildCapiPayload({ ...baseInput, customData: { audience: "league", page_type: undefined, lang: "" } });
  assert.deepEqual(dropsEmpty.data[0].custom_data, { audience: "league" });

  for (const customData of [undefined, {}, { page_type: undefined }]) {
    assert.equal("custom_data" in buildCapiPayload({ ...baseInput, customData }).data[0], false);
  }
  assert.equal("custom_data" in buildCapiPayload(baseInput).data[0], false);
});
