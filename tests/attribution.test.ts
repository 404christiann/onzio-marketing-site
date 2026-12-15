import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE_SECONDS,
  attributionFromSearch,
  formatAttributionText,
  mergeFirstTouch,
  parseAttributionCookie,
  sanitizeAttribution,
  serializeAttributionCookie,
} from "../src/lib/tracking/attribution.ts";

test("constants", () => {
  assert.equal(ATTRIBUTION_COOKIE, "onzio_attr");
  assert.equal(ATTRIBUTION_MAX_AGE_SECONDS, 7776000);
});

test("sanitizeAttribution keeps only allowlisted string keys", () => {
  assert.deepEqual(
    sanitizeAttribution({ utm_source: "meta", gclid: "x", email: "a@b.co", utm_medium: 5, ref: "  partner  " }),
    { utm_source: "meta", ref: "partner" },
  );
});

test("sanitizeAttribution never throws on garbage", () => {
  assert.deepEqual(sanitizeAttribution(null), {});
  assert.deepEqual(sanitizeAttribution("utm_source=meta"), {});
  assert.deepEqual(sanitizeAttribution([1, 2]), {});
  assert.deepEqual(sanitizeAttribution(42), {});
});

test("sanitizeAttribution strips control characters and drops empties", () => {
  assert.deepEqual(sanitizeAttribution({ utm_source: "me\u0000ta\n", utm_medium: " \t ", utm_term: "\u0007" }), { utm_source: "meta" });
});

test("over-length values are dropped, not truncated", () => {
  assert.deepEqual(sanitizeAttribution({ utm_campaign: "a".repeat(101) }), {});
  assert.deepEqual(sanitizeAttribution({ utm_campaign: "a".repeat(100) }), { utm_campaign: "a".repeat(100) });
  assert.deepEqual(sanitizeAttribution({ fbclid: "f".repeat(200) }), { fbclid: "f".repeat(200) });
  assert.deepEqual(sanitizeAttribution({ fbclid: "f".repeat(201) }), {});
});

test("lang must be two lowercase letters", () => {
  assert.deepEqual(sanitizeAttribution({ lang: "es" }), { lang: "es" });
  assert.deepEqual(sanitizeAttribution({ lang: "EN" }), {});
  assert.deepEqual(sanitizeAttribution({ lang: "eng" }), {});
  assert.deepEqual(sanitizeAttribution({ lang: "<s" }), {});
});

test("attributionFromSearch parses and sanitizes a query string", () => {
  assert.deepEqual(attributionFromSearch("?utm_source=meta&utm_medium=paid&foo=bar&lang=es&fbclid=abc123"), {
    utm_source: "meta",
    utm_medium: "paid",
    fbclid: "abc123",
    lang: "es",
  });
  assert.deepEqual(attributionFromSearch(""), {});
});

test("mergeFirstTouch keeps existing values per key", () => {
  assert.deepEqual(mergeFirstTouch({ utm_source: "meta" }, { utm_source: "google", utm_medium: "cpc" }), {
    utm_source: "meta",
    utm_medium: "cpc",
  });
  assert.deepEqual(mergeFirstTouch({}, { utm_source: "google" }), { utm_source: "google" });
  assert.deepEqual(mergeFirstTouch({ ref: "x" }, {}), { ref: "x" });
});

test("cookie round trip", () => {
  const value = { utm_source: "meta", utm_campaign: "spring 50% off; now" };
  const raw = serializeAttributionCookie(value);
  assert.ok(!raw.includes(";"));
  assert.ok(!raw.includes(" "));
  assert.deepEqual(parseAttributionCookie(raw), value);
  assert.deepEqual(parseAttributionCookie(decodeURIComponent(raw)), value);
});

test("garbage cookie parses to an empty object", () => {
  assert.deepEqual(parseAttributionCookie(undefined), {});
  assert.deepEqual(parseAttributionCookie(""), {});
  assert.deepEqual(parseAttributionCookie("%E0%A4%A"), {});
  assert.deepEqual(parseAttributionCookie("not json"), {});
  assert.deepEqual(parseAttributionCookie(encodeURIComponent("[1,2]")), {});
  assert.deepEqual(parseAttributionCookie(encodeURIComponent('{"evil":"x","utm_source":"<b>"}')), { utm_source: "<b>" });
});

test("formatAttributionText returns key: value lines", () => {
  assert.deepEqual(formatAttributionText({ utm_source: "meta", lang: "en" }), ["utm_source: meta", "lang: en"]);
  assert.deepEqual(formatAttributionText({}), []);
});

test("fbclidAt is kept as a sane integer ms and dropped otherwise", () => {
  const ms = 1_700_000_000_000;
  assert.equal(sanitizeAttribution({ fbclid: "abc", fbclidAt: ms }).fbclidAt, ms);
  for (const bad of ["1700000000000", 1.5, NaN, Infinity, -5, 12, 1e20, null, {}]) {
    assert.equal("fbclidAt" in sanitizeAttribution({ fbclid: "abc", fbclidAt: bad }), false);
  }
  assert.equal("fbclidAt" in sanitizeAttribution({ fbclidAt: ms }), false);
});

test("fbclidAt follows first-touch fbclid and never reaches notification text", () => {
  const first = { fbclid: "one", fbclidAt: 1_700_000_000_000 };
  const merged = mergeFirstTouch(first, { fbclid: "two", fbclidAt: 1_800_000_000_000, utm_source: "meta" });
  assert.equal(merged.fbclid, "one");
  assert.equal(merged.fbclidAt, 1_700_000_000_000);
  const later = mergeFirstTouch({ utm_source: "x" }, { fbclid: "two", fbclidAt: 1_800_000_000_000 });
  assert.equal(later.fbclidAt, 1_800_000_000_000);
  const text = formatAttributionText(merged).join("\n");
  assert.ok(!text.includes("fbclidAt"));
  assert.ok(!text.includes("1700000000000"));
});
