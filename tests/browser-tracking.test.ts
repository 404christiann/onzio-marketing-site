import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { currentPageContext, registerPostHog, track, trackPostHogOnly } from "../src/lib/tracking/browser.ts";
import { leadProps } from "../src/lib/tracking/audience.ts";
import { buyerCardClick, languageSwitch } from "../src/lib/tracking/posthog-only.ts";
import { fireClientSchedule } from "../src/lib/booking/client.ts";

type FbqCall = unknown[];
type PostHogCall = { name: string; properties: Record<string, unknown>; options?: unknown };

let fbqCalls: FbqCall[];
let posthogCalls: PostHogCall[];
let cookie: string;
let gpc: boolean;
const saved = {
  window: Object.getOwnPropertyDescriptor(globalThis, "window"),
  document: Object.getOwnPropertyDescriptor(globalThis, "document"),
  navigator: Object.getOwnPropertyDescriptor(globalThis, "navigator"),
};

function define(name: "window" | "document" | "navigator", value: unknown) {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

function restore(name: "window" | "document" | "navigator") {
  const descriptor = saved[name];
  if (descriptor) Object.defineProperty(globalThis, name, descriptor);
  else delete (globalThis as Record<string, unknown>)[name];
}

beforeEach(() => {
  fbqCalls = [];
  posthogCalls = [];
  cookie = "";
  gpc = false;
  process.env.NEXT_PUBLIC_META_PIXEL_ID = "999";
  process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_key";
  define("window", { fbq: (...args: unknown[]) => fbqCalls.push(args) });
  define("document", {
    get cookie() {
      return cookie;
    },
    querySelector: (selector: string) => (selector === "[data-page-type]" ? { getAttribute: () => "leagues" } : null),
    documentElement: { lang: "es" },
  });
  define("navigator", {
    get globalPrivacyControl() {
      return gpc;
    },
  });
  registerPostHog({
    capture: (name: string, properties: Record<string, unknown>, options?: unknown) => {
      posthogCalls.push({ name, properties, options });
    },
  } as never);
});

afterEach(() => {
  restore("window");
  restore("document");
  restore("navigator");
  delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
  delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
});

const lead = () => leadProps({ interest: "league-portal", pageType: "leagues", lang: "es" });

test("currentPageContext reads the page's data-page-type and <html lang>", () => {
  assert.deepEqual(currentPageContext(), { page_type: "leagues", lang: "es" });
});

test("PageView carries page_type and lang to Meta and PostHog", () => {
  track("PageView", { ...currentPageContext() }, { eventId: "evt-pageview-1" });
  assert.deepEqual(fbqCalls, [["track", "PageView", { page_type: "leagues", lang: "es" }, { eventID: "evt-pageview-1" }]]);
  assert.equal(posthogCalls.length, 1);
  assert.equal(posthogCalls[0].name, "PageView");
  assert.equal(posthogCalls[0].properties.page_type, "leagues");
  assert.equal(posthogCalls[0].properties.lang, "es");
});

test("ViewContent carries content_name and page_type", () => {
  track("ViewContent", { content_name: "leagues_features", ...currentPageContext() }, { eventId: "evt-vc-1" });
  assert.deepEqual(fbqCalls[0].slice(0, 3), ["track", "ViewContent", { content_name: "leagues_features", page_type: "leagues", lang: "es" }]);
});

test("the browser Lead carries audience, page_type and lang to Meta, with the shared event id", () => {
  track("Lead", { ...lead() }, { eventId: "evt-lead-1" });
  assert.deepEqual(fbqCalls, [["track", "Lead", { audience: "league", page_type: "leagues", lang: "es" }, { eventID: "evt-lead-1" }]]);
  assert.equal(posthogCalls.length, 0);
});

test("GPC blocks the browser Lead on Meta", () => {
  gpc = true;
  track("Lead", { ...lead() }, { eventId: "evt-lead-gpc" });
  assert.equal(fbqCalls.length, 0);
});

test("the opt-out cookie blocks the browser Lead on Meta", () => {
  cookie = "onzio_privacy_optout=1";
  track("Lead", { ...lead() }, { eventId: "evt-lead-optout" });
  assert.equal(fbqCalls.length, 0);
});

test("GPC and opt-out still leave PostHog as it was: PageView still captured, Meta not", () => {
  gpc = true;
  track("PageView", { ...currentPageContext() }, { eventId: "evt-pv-gpc" });
  assert.equal(fbqCalls.length, 0);
  assert.equal(posthogCalls.length, 1);
  assert.equal(posthogCalls[0].properties.page_type, "leagues");
});

test("the client Schedule carries audience, page_type and lang, and GPC/opt-out block it", () => {
  fireClientSchedule("schedule_bk_one", { audience: "league", page_type: "leagues", lang: "es" });
  assert.deepEqual(fbqCalls, [["track", "Schedule", { audience: "league", page_type: "leagues", lang: "es" }, { eventID: "schedule_bk_one" }]]);

  fbqCalls = [];
  gpc = true;
  fireClientSchedule("schedule_bk_two", { audience: "league", page_type: "leagues", lang: "es" });
  assert.equal(fbqCalls.length, 0);

  gpc = false;
  cookie = "onzio_privacy_optout=1";
  fireClientSchedule("schedule_bk_three", { audience: "league", page_type: "leagues", lang: "es" });
  assert.equal(fbqCalls.length, 0);
});

test("the client Schedule defaults its props from the page: the leagues page is league", () => {
  fireClientSchedule("schedule_bk_page");
  assert.deepEqual(fbqCalls[0][2], { audience: "league", page_type: "leagues", lang: "es" });
});

test("PostHog-only events reach PostHog over sendBeacon and never touch Meta", () => {
  trackPostHogOnly(buyerCardClick("team"));
  trackPostHogOnly(languageSwitch("es", "en"));
  assert.equal(fbqCalls.length, 0);
  assert.deepEqual(
    posthogCalls.map((call) => [call.name, call.properties, call.options]),
    [
      ["buyer_card_click", { page_type: "leagues", lang: "es", audience: "team", target: "/teams" }, { transport: "sendBeacon", send_instantly: true }],
      ["language_switch", { page_type: "leagues", lang: "es", from: "es", to: "en" }, { transport: "sendBeacon", send_instantly: true }],
    ],
  );
});

test("PostHog-only events follow the PostHog plan: GPC and opt-out do not change it, no key means none", () => {
  gpc = true;
  cookie = "onzio_privacy_optout=1";
  trackPostHogOnly(languageSwitch("en", "es"));
  assert.equal(posthogCalls.length, 1);
  assert.equal(fbqCalls.length, 0);

  delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
  trackPostHogOnly(languageSwitch("en", "es"));
  assert.equal(posthogCalls.length, 1);
});

test("a PostHog-only event with no tracking env at all does nothing and does not throw", () => {
  delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
  delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
  assert.doesNotThrow(() => trackPostHogOnly(buyerCardClick("league")));
  assert.equal(posthogCalls.length, 0);
  assert.equal(fbqCalls.length, 0);
});
