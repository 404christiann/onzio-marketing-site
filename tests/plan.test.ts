import { test } from "node:test";
import assert from "node:assert/strict";
import {
  leadResponseBody,
  planBrowserFanout,
  planLeadEvents,
  shouldCaptureInPostHogFromBrowser,
  shouldFireBrowserLead,
} from "../src/lib/tracking/plan.ts";

test("browser skips PostHog for server-owned Lead only", () => {
  assert.equal(shouldCaptureInPostHogFromBrowser("Lead"), false);
  assert.equal(shouldCaptureInPostHogFromBrowser("PageView"), true);
  assert.equal(shouldCaptureInPostHogFromBrowser("ViewContent"), true);
});

test("leadResponseBody flags only real sends", () => {
  assert.deepEqual(leadResponseBody(true), { ok: true, sent: true });
  assert.deepEqual(leadResponseBody(false), { ok: true });
  assert.equal("sent" in leadResponseBody(false), false);
});

const configured = { pixelId: "123", capiToken: "token", posthogKey: "phc_key" };

test("planLeadEvents fires nothing when the email was not sent", () => {
  assert.deepEqual(planLeadEvents({ emailSent: false, blocked: false, ...configured }), { capi: false, posthog: false });
});

test("planLeadEvents: blocked skips CAPI but keeps PostHog", () => {
  assert.deepEqual(planLeadEvents({ emailSent: true, blocked: true, ...configured }), { capi: false, posthog: true });
});

test("planLeadEvents: everything configured and not blocked", () => {
  assert.deepEqual(planLeadEvents({ emailSent: true, blocked: false, ...configured }), { capi: true, posthog: true });
});

test("planLeadEvents: env unset fires nothing", () => {
  assert.deepEqual(planLeadEvents({ emailSent: true, blocked: false }), { capi: false, posthog: false });
  assert.deepEqual(
    planLeadEvents({ emailSent: true, blocked: false, pixelId: "", capiToken: "", posthogKey: "" }),
    { capi: false, posthog: false },
  );
});

test("planLeadEvents: CAPI needs both pixel id and token", () => {
  assert.equal(planLeadEvents({ emailSent: true, blocked: false, pixelId: "123" }).capi, false);
  assert.equal(planLeadEvents({ emailSent: true, blocked: false, capiToken: "token" }).capi, false);
});

test("planBrowserFanout", () => {
  assert.deepEqual(planBrowserFanout({ blocked: false }), { meta: false, posthog: false });
  assert.deepEqual(planBrowserFanout({ blocked: false, pixelId: "123", posthogKey: "phc" }), { meta: true, posthog: true });
  assert.deepEqual(planBrowserFanout({ blocked: true, pixelId: "123", posthogKey: "phc" }), { meta: false, posthog: true });
  assert.deepEqual(planBrowserFanout({ blocked: false, pixelId: "", posthogKey: "" }), { meta: false, posthog: false });
});

test("browser Lead fires only when the server reports sent === true", () => {
  assert.equal(shouldFireBrowserLead({ ok: true, sent: true }), true);
  assert.equal(shouldFireBrowserLead({ ok: true }), false);
  assert.equal(shouldFireBrowserLead({ ok: true, sent: false }), false);
  assert.equal(shouldFireBrowserLead({ sent: undefined }), false);
  assert.equal(shouldFireBrowserLead({ ok: true, sent: "true" as unknown as boolean }), false);
  assert.equal(shouldFireBrowserLead({ ok: true, sent: 1 as unknown as boolean }), false);
  assert.equal(shouldFireBrowserLead(null), false);
  assert.equal(shouldFireBrowserLead(undefined), false);
});
