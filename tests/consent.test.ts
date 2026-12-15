import { test } from "node:test";
import assert from "node:assert/strict";
import { OPT_OUT_COOKIE, hasOptOutCookie, isTrackingBlocked, parseCookieHeader } from "../src/lib/tracking/consent.ts";

test("parseCookieHeader reads name/value pairs", () => {
  assert.deepEqual(parseCookieHeader("a=1; b=two;c=%7B%7D"), { a: "1", b: "two", c: "{}" });
  assert.deepEqual(parseCookieHeader(null), {});
  assert.deepEqual(parseCookieHeader(undefined), {});
  assert.deepEqual(parseCookieHeader(""), {});
});

test("hasOptOutCookie only matches the value 1", () => {
  assert.equal(OPT_OUT_COOKIE, "onzio_privacy_optout");
  assert.equal(hasOptOutCookie("onzio_privacy_optout=1"), true);
  assert.equal(hasOptOutCookie("x=y; onzio_privacy_optout=1"), true);
  assert.equal(hasOptOutCookie("onzio_privacy_optout=0"), false);
  assert.equal(hasOptOutCookie("other=1"), false);
  assert.equal(hasOptOutCookie(null), false);
});

test("browser GPC signal blocks tracking", () => {
  assert.equal(isTrackingBlocked({ gpcSignal: true, sentGpcHeader: null, cookieHeader: null }), true);
});

test("Sec-GPC header blocks only when it is 1", () => {
  assert.equal(isTrackingBlocked({ gpcSignal: false, sentGpcHeader: "1", cookieHeader: null }), true);
  assert.equal(isTrackingBlocked({ gpcSignal: false, sentGpcHeader: " 1 ", cookieHeader: null }), true);
  assert.equal(isTrackingBlocked({ gpcSignal: false, sentGpcHeader: "0", cookieHeader: null }), false);
  assert.equal(isTrackingBlocked({ gpcSignal: false, sentGpcHeader: "true", cookieHeader: null }), false);
  assert.equal(isTrackingBlocked({ gpcSignal: false, sentGpcHeader: null, cookieHeader: null }), false);
  assert.equal(isTrackingBlocked({ gpcSignal: false, sentGpcHeader: undefined, cookieHeader: undefined }), false);
});

test("opt-out cookie blocks tracking", () => {
  assert.equal(isTrackingBlocked({ gpcSignal: false, sentGpcHeader: null, cookieHeader: "a=b; onzio_privacy_optout=1" }), true);
});

test("no signal means not blocked", () => {
  assert.equal(isTrackingBlocked({ gpcSignal: false, sentGpcHeader: null, cookieHeader: "a=b" }), false);
});
