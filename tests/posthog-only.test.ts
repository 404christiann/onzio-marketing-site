import { test } from "node:test";
import assert from "node:assert/strict";
import { buyerCardClick, languageSwitch, postHogOnlyProperties, sendPostHogOnly } from "../src/lib/tracking/posthog-only.ts";
import type { PostHogCapturer } from "../src/lib/tracking/posthog-only.ts";

type Call = { name: string; properties?: Record<string, unknown>; options?: { transport?: string; send_instantly?: boolean } };

function fakePostHog(): { posthog: PostHogCapturer; calls: Call[] } {
  const calls: Call[] = [];
  return {
    calls,
    posthog: {
      capture(name, properties, options) {
        calls.push({ name, properties, options });
      },
    },
  };
}

test("buyerCardClick: audience and a locale-neutral target", () => {
  assert.deepEqual(buyerCardClick("team"), { name: "buyer_card_click", props: { audience: "team", target: "/teams" } });
  assert.deepEqual(buyerCardClick("league"), { name: "buyer_card_click", props: { audience: "league", target: "/leagues" } });
});

test("languageSwitch: from and to", () => {
  assert.deepEqual(languageSwitch("en", "es"), { name: "language_switch", props: { from: "en", to: "es" } });
  assert.deepEqual(languageSwitch("es", "en"), { name: "language_switch", props: { from: "es", to: "en" } });
});

test("postHogOnlyProperties adds page_type and lang to the event's props", () => {
  assert.deepEqual(postHogOnlyProperties(buyerCardClick("team"), { page_type: "home", lang: "es" }), {
    page_type: "home",
    lang: "es",
    audience: "team",
    target: "/teams",
  });
  assert.deepEqual(postHogOnlyProperties(languageSwitch("en", "es"), { page_type: "leagues", lang: "en" }), {
    page_type: "leagues",
    lang: "en",
    from: "en",
    to: "es",
  });
  assert.deepEqual(postHogOnlyProperties(languageSwitch("en", "es"), {}), { from: "en", to: "es" });
});

test("the event's own props win over the page context", () => {
  const event = { name: "language_switch", props: { from: "es", to: "en" } } as const;
  assert.equal(postHogOnlyProperties(event, { lang: "en" }).from, "es");
});

test("sendPostHogOnly captures at once over sendBeacon so a navigating click still reports", () => {
  const { posthog, calls } = fakePostHog();
  const sent = sendPostHogOnly(buyerCardClick("league"), { enabled: true, posthog, context: { page_type: "home", lang: "en" } });
  assert.equal(sent, true);
  assert.deepEqual(calls, [
    {
      name: "buyer_card_click",
      properties: { page_type: "home", lang: "en", audience: "league", target: "/leagues" },
      options: { transport: "sendBeacon", send_instantly: true },
    },
  ]);
});

test("sendPostHogOnly does nothing without a PostHog key or before posthog-js has loaded", () => {
  const { posthog, calls } = fakePostHog();
  assert.equal(sendPostHogOnly(languageSwitch("en", "es"), { enabled: false, posthog, context: {} }), false);
  assert.equal(sendPostHogOnly(languageSwitch("en", "es"), { enabled: true, posthog: undefined, context: {} }), false);
  assert.equal(calls.length, 0);
});

test("a throwing PostHog never reaches the click handler", () => {
  const posthog: PostHogCapturer = {
    capture() {
      throw new Error("posthog down");
    },
  };
  assert.equal(sendPostHogOnly(languageSwitch("en", "es"), { enabled: true, posthog, context: {} }), false);
});
