import { test } from "node:test";
import assert from "node:assert/strict";
import {
  attributionFromMetadata,
  buildBookingConfig,
  fbcFromFbclid,
  normalizeCalLink,
  resolveFbc,
  sanitizeUserAgent,
} from "../src/lib/booking/metadata.ts";
import {
  attributionFromSearch,
  fbclidAtFromCookie,
  mergeFirstTouch,
  parseAttributionCookie,
  sanitizeAttribution,
} from "../src/lib/booking/attribution.ts";

test("normalizeCalLink accepts plain links and full URLs", () => {
  assert.equal(normalizeCalLink("onzio/intro"), "onzio/intro");
  assert.equal(normalizeCalLink("  onzio/intro-call  "), "onzio/intro-call");
  assert.equal(normalizeCalLink("https://cal.com/onzio/intro"), "onzio/intro");
  assert.equal(normalizeCalLink("http://cal.com/onzio/intro?x=1#y"), "onzio/intro");
  assert.equal(normalizeCalLink("team/onzio.futbol/intro_15"), "team/onzio.futbol/intro_15");
});

test("normalizeCalLink rejects empty, traversal and bad characters", () => {
  const bad: Array<string | undefined> = [
    undefined,
    "",
    "   ",
    "https://cal.com/",
    "onzio/../admin",
    "..",
    "https://cal.com/onzio/%zz",
    "onzio intro",
    "onzio/intro?x=1",
    "onzio\"><script>",
    "javascript:alert(1)",
    "a".repeat(101),
  ];
  for (const value of bad) {
    assert.equal(normalizeCalLink(value), undefined, `expected undefined for ${JSON.stringify(value)}`);
  }
});

test("buildBookingConfig maps attribution, lang and fb cookies", () => {
  const config = buildBookingConfig({
    attribution: { utm_source: "facebook", utm_medium: "paid", fbclid: "IwAR1", ref: "partner" },
    lang: "en",
    blocked: false,
    fbp: "fb.1.1700000000000.123",
    fbc: "fb.1.1700000000000.IwAR1",
  });
  assert.deepEqual(config, {
    "metadata[onzio_src]": "site_button",
    "metadata[utm_source]": "facebook",
    "metadata[utm_medium]": "paid",
    "metadata[fbclid]": "IwAR1",
    "metadata[ref]": "partner",
    "metadata[lang]": "en",
    "metadata[fbp]": "fb.1.1700000000000.123",
    "metadata[fbc]": "fb.1.1700000000000.IwAR1",
  });
});

test("buildBookingConfig enforces caps and patterns", () => {
  const config = buildBookingConfig({
    attribution: {
      utm_source: "s".repeat(101),
      utm_campaign: "c".repeat(100),
      fbclid: "f".repeat(200),
      utm_term: "t".repeat(150),
    },
    lang: "english",
    blocked: false,
    fbp: "fb.1.1.1;evil",
    fbc: "c".repeat(201),
  });
  assert.deepEqual(config, {
    "metadata[onzio_src]": "site_button",
    "metadata[utm_campaign]": "c".repeat(100),
    "metadata[fbclid]": "f".repeat(200),
  });
  for (const [key, value] of Object.entries(config)) {
    const max = key === "metadata[fbclid]" || key === "metadata[fbp]" || key === "metadata[fbc]" ? 200 : 100;
    assert.ok(value.length <= max, key);
  }
});

test("buildBookingConfig marks blocked visitors and drops fb cookies", () => {
  const config = buildBookingConfig({
    attribution: { utm_source: "google" },
    lang: "en",
    blocked: true,
    fbp: "fb.1.1700000000000.123",
    fbc: "fb.1.1700000000000.IwAR1",
    userAgent: "Mozilla/5.0 Test",
  });
  assert.deepEqual(config, {
    "metadata[onzio_src]": "site_button",
    "metadata[utm_source]": "google",
    "metadata[lang]": "en",
    "metadata[tracking_blocked]": "1",
  });
});

test("buildBookingConfig never emits PII keys", () => {
  const hostile = {
    utm_source: "ok",
    email: "a@b.co",
    phone: "+15035550100",
    name: "Pat",
  } as unknown as Record<string, string>;
  const config = buildBookingConfig({ attribution: hostile, lang: "en", blocked: false, fbp: undefined, fbc: undefined });
  const allowed = new Set([
    "metadata[onzio_src]",
    "metadata[client_ua]",
    "metadata[utm_source]",
    "metadata[utm_medium]",
    "metadata[utm_campaign]",
    "metadata[utm_term]",
    "metadata[utm_content]",
    "metadata[fbclid]",
    "metadata[ref]",
    "metadata[lang]",
    "metadata[tracking_blocked]",
    "metadata[fbp]",
    "metadata[fbc]",
  ]);
  for (const key of Object.keys(config)) assert.ok(allowed.has(key), key);
  const json = JSON.stringify(config);
  assert.equal(json.includes("a@b.co"), false);
  assert.equal(json.includes("+15035550100"), false);
  assert.equal(json.includes("Pat"), false);
});

test("attributionFromMetadata survives hostile input", () => {
  const empty = { attribution: {}, lang: undefined, blocked: false, fbp: undefined, fbc: undefined, userAgent: undefined };
  for (const input of [undefined, null, "string", 42, [], ["utm_source"], true]) {
    assert.deepEqual(attributionFromMetadata(input), empty);
  }

  const proto = Object.create({ utm_source: "inherited", tracking_blocked: "1" }) as Record<string, unknown>;
  assert.deepEqual(attributionFromMetadata(proto), empty);

  const result = attributionFromMetadata({
    utm_source: { nested: true },
    utm_medium: ["cpc"],
    utm_campaign: "x".repeat(101),
    utm_content: "\u0000\u001f",
    ref: "  partner  ",
    lang: "EN",
    tracking_blocked: 1,
    fbp: "fb.1.1.1 <script>",
    fbc: "fb.1.1.2",
    client_ua: { nested: true },
    __proto__: { utm_term: "polluted" },
  });
  assert.deepEqual(result, {
    attribution: { ref: "partner" },
    lang: undefined,
    blocked: false,
    fbp: undefined,
    fbc: "fb.1.1.2",
    userAgent: undefined,
  });

  assert.equal(attributionFromMetadata({ tracking_blocked: "true" }).blocked, false);
  assert.equal(attributionFromMetadata({ tracking_blocked: "1", fbp: "fb.1.1.1" }).blocked, true);
  assert.equal(attributionFromMetadata({ tracking_blocked: "1", fbp: "fb.1.1.1" }).fbp, undefined);
});

test("sanitizeUserAgent trims, strips control chars and caps at 300", () => {
  assert.equal(sanitizeUserAgent("  Mozilla/5.0 (X11)\u0000\u0007\r\n "), "Mozilla/5.0 (X11)");
  assert.equal(sanitizeUserAgent("a".repeat(500)), "a".repeat(300));
  assert.equal(sanitizeUserAgent("\u0001\u0002  "), undefined);
  for (const value of [undefined, null, 42, {}, ["ua"], ""]) assert.equal(sanitizeUserAgent(value), undefined);
});

test("user agent round-trips through booking metadata, unless blocked", () => {
  const ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15";
  const base = { attribution: {}, lang: "en", fbp: undefined, fbc: undefined };
  const config = buildBookingConfig({ ...base, blocked: false, userAgent: ua });
  assert.equal(config["metadata[client_ua]"], ua);
  assert.equal(attributionFromMetadata({ client_ua: config["metadata[client_ua]"] }).userAgent, ua);
  assert.equal("metadata[client_ua]" in buildBookingConfig({ ...base, blocked: true, userAgent: ua }), false);
  assert.equal("metadata[client_ua]" in buildBookingConfig({ ...base, blocked: false }), false);
  assert.equal(attributionFromMetadata({ tracking_blocked: "1", client_ua: ua }).userAgent, undefined);
});

test("server-side read sanitizes the user agent again", () => {
  assert.equal(attributionFromMetadata({ client_ua: "  Evil\u0000UA\n" }).userAgent, "EvilUA");
  assert.equal(attributionFromMetadata({ client_ua: "u".repeat(1000) }).userAgent, "u".repeat(300));
  assert.equal(attributionFromMetadata({ client_ua: "" }).userAgent, undefined);
  assert.equal(attributionFromMetadata({ client_ua: 7 }).userAgent, undefined);
  const inherited = Object.create({ client_ua: "inherited" }) as Record<string, unknown>;
  assert.equal(attributionFromMetadata(inherited).userAgent, undefined);
});

test("the site button marker is always sent, even when blocked", () => {
  for (const blocked of [true, false]) {
    const config = buildBookingConfig({ attribution: {}, lang: undefined, blocked, fbp: undefined, fbc: undefined });
    assert.equal(config["metadata[onzio_src]"], "site_button");
  }
});

test("fbcFromFbclid builds fb.1.<ms>.<fbclid> and validates", () => {
  assert.equal(fbcFromFbclid("IwAR123", 1700000000000), "fb.1.1700000000000.IwAR123");
  assert.equal(fbcFromFbclid("bad id;", 1700000000000), undefined);
  assert.equal(fbcFromFbclid("", 1700000000000), undefined);
  assert.equal(fbcFromFbclid(undefined, 1700000000000), undefined);
  assert.equal(fbcFromFbclid("IwAR123", 0), undefined);
  assert.equal(fbcFromFbclid("IwAR123", -5), undefined);
  assert.equal(fbcFromFbclid("IwAR123", 1.5), undefined);
  assert.equal(fbcFromFbclid("IwAR123", Number.NaN), undefined);
  assert.equal(fbcFromFbclid("IwAR123", Number.POSITIVE_INFINITY), undefined);
  assert.equal(fbcFromFbclid("f".repeat(200), 1700000000000), undefined);
});

test("resolveFbc: cookie wins, then fbclid + fbclidAt, then fbclid + now; blocked -> none", () => {
  const now = 1800000000000;
  const base = { blocked: false, fbcCookie: undefined, fbclid: "IwAR9", fbclidAtMs: undefined, nowMs: now };
  assert.equal(resolveFbc({ ...base, fbcCookie: "fb.1.1.cookie", fbclidAtMs: 1700000000000 }), "fb.1.1.cookie");
  assert.equal(resolveFbc({ ...base, fbclidAtMs: 1700000000000 }), "fb.1.1700000000000.IwAR9");
  assert.equal(resolveFbc(base), `fb.1.${now}.IwAR9`);
  for (const bad of [0, -1, 1.5, Number.NaN, now + 10_000]) {
    assert.equal(resolveFbc({ ...base, fbclidAtMs: bad }), `fb.1.${now}.IwAR9`, String(bad));
  }
  assert.equal(resolveFbc({ ...base, fbcCookie: "bad cookie;" }), `fb.1.${now}.IwAR9`);
  assert.equal(resolveFbc({ ...base, fbclid: "bad id;" }), undefined);
  assert.equal(resolveFbc({ ...base, fbclid: undefined }), undefined);
  assert.equal(resolveFbc({ ...base, blocked: true, fbcCookie: "fb.1.1.cookie" }), undefined);
  assert.equal(resolveFbc({ ...base, blocked: true, fbclidAtMs: 1700000000000 }), undefined);
});

test("fbclidAtFromCookie reads a sane integer from the attribution cookie", () => {
  const encode = (value: unknown) => encodeURIComponent(JSON.stringify(value));
  assert.equal(fbclidAtFromCookie(encode({ fbclid: "x", fbclidAt: 1700000000000 })), 1700000000000);
  assert.equal(fbclidAtFromCookie(JSON.stringify({ fbclidAt: "1700000000000" })), 1700000000000);
  for (const bad of [0, -1, 1.5, "abc", null, true, [1], {}, 1e300]) {
    assert.equal(fbclidAtFromCookie(encode({ fbclidAt: bad })), undefined, JSON.stringify(bad));
  }
  assert.equal(fbclidAtFromCookie(encode({ utm_source: "x" })), undefined);
  assert.equal(fbclidAtFromCookie("%zz"), undefined);
  assert.equal(fbclidAtFromCookie("not json"), undefined);
  assert.equal(fbclidAtFromCookie(undefined), undefined);
  assert.equal(fbclidAtFromCookie(encode([1700000000000])), undefined);
});

test("attribution helpers sanitize, parse cookies and keep first touch", () => {
  assert.deepEqual(sanitizeAttribution({ utm_source: " x ", other: "y", lang: "es" }), { utm_source: "x", lang: "es" });
  assert.deepEqual(attributionFromSearch("?utm_source=fb&utm_medium=&foo=bar&lang=en"), { utm_source: "fb", lang: "en" });

  const cookie = encodeURIComponent(JSON.stringify({ utm_source: "first", utm_medium: "cpc" }));
  assert.deepEqual(parseAttributionCookie(cookie), { utm_source: "first", utm_medium: "cpc" });
  assert.deepEqual(parseAttributionCookie(JSON.stringify({ ref: "abc" })), { ref: "abc" });
  assert.deepEqual(parseAttributionCookie("%zz"), {});
  assert.deepEqual(parseAttributionCookie("not json"), {});
  assert.deepEqual(parseAttributionCookie(undefined), {});

  assert.deepEqual(mergeFirstTouch({ utm_source: "first" }, { utm_source: "second", utm_medium: "cpc" }), {
    utm_source: "first",
    utm_medium: "cpc",
  });
  assert.deepEqual(mergeFirstTouch({}, { utm_source: "second" }), { utm_source: "second" });
});

test("buildBookingConfig adds audience and page_type next to utm and lang", () => {
  const config = buildBookingConfig({
    attribution: { utm_source: "facebook", ref: "partner" },
    lang: "es",
    blocked: false,
    fbp: undefined,
    fbc: undefined,
    audience: "league",
    pageType: "leagues",
  });
  assert.deepEqual(config, {
    "metadata[onzio_src]": "site_button",
    "metadata[utm_source]": "facebook",
    "metadata[ref]": "partner",
    "metadata[lang]": "es",
    "metadata[audience]": "league",
    "metadata[page_type]": "leagues",
  });
});

test("buildBookingConfig sends audience and page_type even when tracking is blocked (page context, not personal data)", () => {
  const config = buildBookingConfig({
    attribution: {},
    lang: "en",
    blocked: true,
    fbp: "fb.1.1.1",
    fbc: "fb.1.1.2",
    audience: "team",
    pageType: "teams",
  });
  assert.equal(config["metadata[audience]"], "team");
  assert.equal(config["metadata[page_type]"], "teams");
  assert.equal(config["metadata[tracking_blocked]"], "1");
  assert.equal("metadata[fbp]" in config, false);
  assert.equal("metadata[fbc]" in config, false);
});

test("buildBookingConfig leaves out audience and page_type when they are missing or not allowed values", () => {
  const base = { attribution: {}, lang: "en", blocked: false, fbp: undefined, fbc: undefined };
  const bad = buildBookingConfig({
    ...base,
    audience: "<b>team</b>" as never,
    pageType: "book" as never,
  });
  assert.equal("metadata[audience]" in bad, false);
  assert.equal("metadata[page_type]" in bad, false);
  const none = buildBookingConfig(base);
  assert.equal("metadata[audience]" in none, false);
  assert.equal("metadata[page_type]" in none, false);
});

test("audience and page_type round trip through the metadata", () => {
  for (const [audience, pageType] of [["team", "teams"], ["league", "leagues"], ["other", "home"], ["other", "privacy"]] as const) {
    const config = buildBookingConfig({ attribution: { utm_source: "x" }, lang: "en", blocked: false, fbp: undefined, fbc: undefined, audience, pageType });
    // Cal.com hands the prefill params back as a plain metadata object.
    const metadata = Object.fromEntries(Object.entries(config).map(([key, value]) => [key.replace(/^metadata\[(.*)\]$/, "$1"), value]));
    const read = attributionFromMetadata(metadata);
    assert.equal(read.audience, audience);
    assert.equal(read.pageType, pageType);
    assert.equal(read.lang, "en");
    assert.deepEqual(read.attribution, { utm_source: "x" });
  }
});

test("attributionFromMetadata rejects junk audience and page_type values", () => {
  const notAValue: unknown[] = ["", "Team", "league ", "<script>", "constructor", "__proto__", 1, null, true, ["team"], ["teams"], { a: 1 }, "x".repeat(500)];
  for (const value of notAValue) {
    const read = attributionFromMetadata({ audience: value, page_type: value });
    assert.equal("audience" in read, false, JSON.stringify(value));
    assert.equal("pageType" in read, false, JSON.stringify(value));
  }
  const swapped = attributionFromMetadata({ audience: "teams", page_type: "team" });
  assert.equal("audience" in swapped, false);
  assert.equal("pageType" in swapped, false);
  assert.equal(attributionFromMetadata({ audience: "team", page_type: "book" }).pageType, undefined);
  assert.equal(attributionFromMetadata({ audience: "bogus", page_type: "teams" }).audience, undefined);
  assert.equal(attributionFromMetadata({ audience: "bogus", page_type: "teams" }).pageType, "teams");
});

test("attributionFromMetadata ignores inherited audience and page_type", () => {
  const proto = Object.create({ audience: "team", page_type: "teams" }) as Record<string, unknown>;
  const read = attributionFromMetadata(proto);
  assert.equal(read.audience, undefined);
  assert.equal(read.pageType, undefined);
});
