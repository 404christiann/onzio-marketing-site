import { test } from "node:test";
import assert from "node:assert/strict";
import { handleContactRequest } from "../src/lib/tracking/contact-handler.ts";
import type { ContactEmailMessage, ContactHandlerDeps } from "../src/lib/tracking/contact-handler.ts";
import type { CapiPayload, PostHogCaptureBody } from "../src/lib/tracking/capi.ts";
import { contactInterests, legacyContactInterests } from "../src/lib/contact.ts";

const EVENT_ID = "123e4567-e89b-12d3-a456-426614174000";

const FULL_ENV = {
  RESEND_API_KEY: "re_key",
  CONTACT_TO_EMAIL: "to@example.com",
  CONTACT_FROM_EMAIL: "from@example.com",
  NEXT_PUBLIC_META_PIXEL_ID: "999",
  META_CAPI_ACCESS_TOKEN: "token",
  NEXT_PUBLIC_POSTHOG_KEY: "phc_key",
};

const validBody = {
  name: "Coach Carter",
  email: "coach@example.com",
  phone: "(555) 123-4567",
  interest: "team-portal",
  eventId: EVENT_ID,
};

type Harness = {
  deps: ContactHandlerDeps;
  emails: ContactEmailMessage[];
  capi: Array<{ payload: CapiPayload; config: { pixelId: string; token: string } }>;
  posthog: Array<{ body: PostHogCaptureBody; host: string }>;
  scheduled: number;
  pending: Promise<void>[];
};

function harness(overrides: Partial<ContactHandlerDeps> = {}): Harness {
  const h: Harness = { emails: [], capi: [], posthog: [], scheduled: 0, pending: [], deps: undefined as never };
  h.deps = {
    env: FULL_ENV,
    sendEmail: async (message) => {
      h.emails.push(message);
      return { error: null };
    },
    scheduleAfter: (fn) => {
      h.scheduled += 1;
      h.pending.push(fn());
    },
    sendCapi: async (payload, config) => {
      h.capi.push({ payload, config });
    },
    sendPostHog: async (body, host) => {
      h.posthog.push({ body, host });
    },
    ...overrides,
  };
  return h;
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://onziofutbol.com/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

async function run(h: Harness, body: unknown, headers: Record<string, string> = {}) {
  const response = await handleContactRequest(post(body, headers), h.deps);
  await Promise.all(h.pending);
  return response;
}

test("fbc uses the stored fbclid capture time, not now", async () => {
  const h = harness();
  const response = await run(h, { ...validBody, attribution: { fbclid: "abc123", fbclidAt: 1_700_000_000_000 } });
  assert.equal(response.status, 200);
  assert.equal(h.capi.length, 1);
  assert.equal(h.capi[0].payload.data[0].user_data.fbc, "fb.1.1700000000000.abc123");
});

test("_fbc cookie wins over attribution fbclid", async () => {
  const h = harness();
  await run(h, { ...validBody, attribution: { fbclid: "abc123", fbclidAt: 1_700_000_000_000 } }, { cookie: "_fbc=fb.1.1600000000000.cookieid" });
  assert.equal(h.capi[0].payload.data[0].user_data.fbc, "fb.1.1600000000000.cookieid");
});

test("fbclid without fbclidAt falls back to the current time", async () => {
  const h = harness();
  const before = Date.now();
  await run(h, { ...validBody, attribution: { fbclid: "abc123" } });
  const after = Date.now();
  const fbc = h.capi[0].payload.data[0].user_data.fbc as string;
  assert.match(fbc, /^fb\.1\.\d{13}\.abc123$/);
  const stamp = Number(fbc.split(".")[2]);
  assert.ok(stamp >= before && stamp <= after);
});

test("no fbclid and no cookie means no fbc", async () => {
  const h = harness();
  await run(h, validBody);
  assert.equal("fbc" in h.capi[0].payload.data[0].user_data, false);
});

test("successful send responds {ok:true, sent:true}", async () => {
  const h = harness();
  const response = await run(h, validBody);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, sent: true });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(h.emails.length, 1);
  assert.equal(h.emails[0].replyTo, "coach@example.com");
});

test("sent is true when Resend returns error undefined", async () => {
  const h = harness({ sendEmail: async () => ({ error: undefined }) });
  const response = await run(h, validBody);
  assert.deepEqual(await response.json(), { ok: true, sent: true });
});

test("honeypot returns plain {ok:true} and sends nothing", async () => {
  const h = harness();
  const response = await run(h, { ...validBody, companyWebsite: "http://spam.example" });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body, { ok: true });
  assert.equal("sent" in body, false);
  assert.equal(h.emails.length, 0);
  assert.equal(h.capi.length, 0);
  assert.equal(h.posthog.length, 0);
  assert.equal(h.scheduled, 0);
});

test("Resend error returns 502 without sent or tracking", async () => {
  const h = harness({ sendEmail: async () => ({ error: { message: "nope" } }) });
  const response = await run(h, validBody);
  assert.equal(response.status, 502);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal("sent" in body, false);
  assert.equal(h.scheduled, 0);
  assert.equal(h.capi.length + h.posthog.length, 0);
});

test("sendEmail throwing returns 502 without tracking", async () => {
  const h = harness({
    sendEmail: async () => {
      throw new Error("network");
    },
  });
  const response = await run(h, validBody);
  assert.equal(response.status, 502);
  assert.equal("sent" in (await response.json()), false);
  assert.equal(h.scheduled, 0);
  assert.equal(h.capi.length + h.posthog.length, 0);
});

test("tracking is scheduled only after the email send resolves", async () => {
  const order: string[] = [];
  const h = harness({
    sendEmail: async () => {
      order.push("email");
      return { error: null };
    },
    scheduleAfter: (fn) => {
      order.push("schedule");
      h.pending.push(fn());
    },
  });
  await run(h, validBody);
  assert.deepEqual(order, ["email", "schedule"]);
});

test("PostHog Lead is sent from the server with the event id", async () => {
  const h = harness();
  await run(h, { ...validBody, lang: "es", posthogId: "anon-1", attribution: { utm_source: "meta", fbclid: "abc", fbclidAt: 1_700_000_000_000 } });
  assert.equal(h.posthog.length, 1);
  const { body, host } = h.posthog[0];
  assert.equal(host, "https://us.i.posthog.com");
  assert.equal(body.event, "Lead");
  assert.equal(body.distinct_id, "anon-1");
  assert.equal(body.properties.event_id, EVENT_ID);
  assert.equal(body.properties.lang, "es");
  assert.equal(body.properties.utm_source, "meta");
  assert.equal("fbclidAt" in body.properties, false);
});

test("no eventId means the email is sent but nothing is tracked", async () => {
  const h = harness();
  const withoutEventId: Record<string, unknown> = { ...validBody };
  delete withoutEventId.eventId;
  const response = await run(h, withoutEventId);
  assert.deepEqual(await response.json(), { ok: true, sent: true });
  assert.equal(h.scheduled, 0);
});

test("unset tracking env sends no tracking", async () => {
  const h = harness({
    env: { RESEND_API_KEY: "re_key", CONTACT_TO_EMAIL: "to@example.com", CONTACT_FROM_EMAIL: "from@example.com" },
  });
  const response = await run(h, validBody);
  assert.deepEqual(await response.json(), { ok: true, sent: true });
  assert.equal(h.scheduled, 0);
  assert.equal(h.capi.length + h.posthog.length, 0);
});

test("opt-out cookie alone blocks CAPI but PostHog Lead still sends", async () => {
  const h = harness();
  await run(h, validBody, { cookie: "onzio_privacy_optout=1" });
  assert.equal(h.capi.length, 0);
  assert.equal(h.posthog.length, 1);
});

test("Sec-GPC header alone blocks CAPI but PostHog Lead still sends", async () => {
  const h = harness();
  await run(h, validBody, { "sec-gpc": "1" });
  assert.equal(h.capi.length, 0);
  assert.equal(h.posthog.length, 1);
});

test("a throwing tracking sender never changes the response", async () => {
  const h = harness({
    sendCapi: async () => {
      throw new Error("meta down");
    },
  });
  const response = await run(h, validBody);
  assert.deepEqual(await response.json(), { ok: true, sent: true });
  assert.equal(h.posthog.length, 1);
});

test("missing email config returns 503 and sends nothing", async () => {
  const h = harness({ env: {} });
  const response = await run(h, validBody);
  assert.equal(response.status, 503);
  assert.equal(h.emails.length, 0);
});

test("each shown interest is accepted and its label goes in the subject", async () => {
  for (const { value, label } of contactInterests) {
    const h = harness();
    const response = await run(h, { ...validBody, interest: value });
    assert.equal(response.status, 200, value);
    assert.equal(h.emails.length, 1, value);
    assert.ok(h.emails[0].subject.includes(label), value);
    assert.ok(h.emails[0].text.includes(`Interest: ${label}`), value);
  }
});

test("the lead email subject, text and heading have no dashes and never say club", async () => {
  for (const { value } of [...contactInterests, ...legacyContactInterests]) {
    const h = harness();
    await run(h, { ...validBody, interest: value });
    const { subject, text, html } = h.emails[0];
    assert.match(subject, /^New Onzio inquiry: /, value);
    for (const part of [subject, text, html]) {
      assert.doesNotMatch(part, /[\u2013\u2014]/, `${value} has an em or en dash`);
      assert.doesNotMatch(part, /\bclubs?\b/i, `${value} says club`);
    }
  }
});

test("legacy interests from cached pages are still accepted", async () => {
  for (const { value, label } of legacyContactInterests) {
    const h = harness();
    const response = await run(h, { ...validBody, interest: value });
    assert.equal(response.status, 200, value);
    assert.deepEqual(await response.json(), { ok: true, sent: true });
    assert.equal(h.emails.length, 1, value);
    assert.ok(h.emails[0].text.includes(`Interest: ${label}`), value);
  }
});

test("an unknown interest, or one that names an Object.prototype key, is rejected with 400", async () => {
  for (const interest of ["nope", "", "constructor", "toString", "__proto__"]) {
    const h = harness();
    const response = await run(h, { ...validBody, interest });
    assert.equal(response.status, 400, JSON.stringify(interest));
    assert.equal(h.emails.length, 0);
  }
});

const SHOWN_AUDIENCES = [
  ["team-portal", "team"],
  ["league-portal", "league"],
  ["registration-forms", "other"],
  ["something-else", "other"],
  ["new-club-website", "team"],
  ["replace-club-website", "team"],
  ["learn-about-onzio", "other"],
] as const;

test("Lead CAPI custom_data has the audience from the interest, the validated page_type and lang", async () => {
  for (const [interest, audience] of SHOWN_AUDIENCES) {
    const h = harness();
    await run(h, { ...validBody, interest, pageType: "leagues", lang: "es" });
    assert.equal(h.capi.length, 1, interest);
    assert.deepEqual(h.capi[0].payload.data[0].custom_data, { audience, page_type: "leagues", lang: "es" }, interest);
    assert.equal(h.capi[0].payload.data[0].event_id, EVENT_ID);
  }
});

test("the audience is derived from the interest, never taken from the client", async () => {
  const h = harness();
  await run(h, { ...validBody, interest: "team-portal", audience: "league", pageType: "leagues" });
  assert.equal(h.capi[0].payload.data[0].custom_data?.audience, "team");
  assert.equal(h.posthog[0].body.properties.audience, "team");
});

test("an unknown, wrong-typed or hostile page_type is dropped from CAPI, PostHog and the email", async () => {
  for (const pageType of ["book", "<script>alert(1)</script>", "Teams", "", "constructor", "__proto__", 7, null, { toString: "x" }, ["teams"]]) {
    const h = harness();
    const response = await run(h, { ...validBody, pageType, lang: "en" });
    assert.equal(response.status, 200, JSON.stringify(pageType));
    assert.deepEqual(h.capi[0].payload.data[0].custom_data, { audience: "team", lang: "en" }, JSON.stringify(pageType));
    assert.equal("page_type" in h.posthog[0].body.properties, false, JSON.stringify(pageType));
    const { text, html } = h.emails[0];
    assert.doesNotMatch(text, /^Page:/m, JSON.stringify(pageType));
    assert.doesNotMatch(html, />Page</, JSON.stringify(pageType));
    assert.equal(text.includes("script"), false);
    assert.equal(html.includes("<script"), false);
  }
});

test("a missing page_type (a page cached before this change) still sends the Lead with an audience", async () => {
  const h = harness();
  await run(h, validBody);
  assert.deepEqual(h.capi[0].payload.data[0].custom_data, { audience: "team" });
  assert.equal(h.posthog[0].body.properties.audience, "team");
});

test("PostHog Lead carries audience, page_type and lang", async () => {
  const h = harness();
  await run(h, { ...validBody, interest: "league-portal", pageType: "home", lang: "es" });
  const { properties } = h.posthog[0].body;
  assert.equal(properties.audience, "league");
  assert.equal(properties.page_type, "home");
  assert.equal(properties.lang, "es");
});

test("the lead email text and HTML have Audience and Page lines", async () => {
  const h = harness();
  await run(h, { ...validBody, interest: "league-portal", pageType: "leagues", lang: "es" });
  const { text, html } = h.emails[0];
  assert.match(text, /\nInterest: League website and portal\nAudience: league\nPage: leagues\nLanguage: es/);
  assert.match(html, /<td[^>]*>Audience<\/td><td[^>]*>league<\/td>/);
  assert.match(html, /<td[^>]*>Page<\/td><td[^>]*>leagues<\/td>/);
});

test("the email has an Audience line but no Page line when the page type is unknown", async () => {
  const h = harness();
  await run(h, { ...validBody, interest: "something-else", pageType: "nope" });
  const { text, html } = h.emails[0];
  assert.match(text, /\nAudience: other(\n|$)/);
  assert.doesNotMatch(text, /Page:/);
  assert.match(html, />Audience<\/td><td[^>]*>other</);
  assert.doesNotMatch(html, />Page</);
});

test("the new lead email lines keep the no-dash, no-club rule", async () => {
  for (const [interest] of SHOWN_AUDIENCES) {
    const h = harness();
    await run(h, { ...validBody, interest, pageType: "teams", lang: "en" });
    const { text, html } = h.emails[0];
    for (const part of [text, html]) {
      assert.doesNotMatch(part, /[–—]/, interest);
      assert.doesNotMatch(part, /\bclubs?\b/i, interest);
    }
  }
});

test("GPC header and opt-out cookie still block CAPI for a Lead with the new props", async () => {
  const blockers: Array<Record<string, string>> = [{ "sec-gpc": "1" }, { cookie: "onzio_privacy_optout=1" }];
  for (const headers of blockers) {
    const h = harness();
    const response = await run(h, { ...validBody, pageType: "teams", lang: "en" }, headers);
    assert.equal(response.status, 200);
    assert.equal(h.capi.length, 0, JSON.stringify(headers));
    assert.equal(h.posthog.length, 1, JSON.stringify(headers));
    assert.equal(h.posthog[0].body.properties.audience, "team");
    assert.equal(h.posthog[0].body.properties.page_type, "teams");
  }
});

test("the new fields do not make the contact endpoint accept what it rejected before", async () => {
  const h = harness();
  const response = await run(h, { ...validBody, interest: "nope", pageType: "teams" });
  assert.equal(response.status, 400);
  assert.equal(h.emails.length, 0);
  assert.equal(h.capi.length, 0);
});
