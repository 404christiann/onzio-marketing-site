import { test } from "node:test";
import assert from "node:assert/strict";
import { contactInterests, legacyContactInterests } from "../src/lib/contact.ts";
import {
  AUDIENCES,
  audienceForInterest,
  audienceForPageType,
  isAudience,
  leadProps,
  scheduleProps,
} from "../src/lib/tracking/audience.ts";

test("audienceForInterest: the interests the form shows", () => {
  assert.equal(audienceForInterest("team-portal"), "team");
  assert.equal(audienceForInterest("league-portal"), "league");
  assert.equal(audienceForInterest("registration-forms"), "other");
  assert.equal(audienceForInterest("something-else"), "other");
});

test("audienceForInterest: legacy interests from cached pages", () => {
  assert.equal(audienceForInterest("new-club-website"), "team");
  assert.equal(audienceForInterest("replace-club-website"), "team");
  assert.equal(audienceForInterest("learn-about-onzio"), "other");
});

test("audienceForInterest covers every accepted interest with a valid audience", () => {
  for (const { value } of [...contactInterests, ...legacyContactInterests]) {
    assert.ok(isAudience(audienceForInterest(value)), value);
  }
});

test("audienceForInterest: unknown or hostile input is other", () => {
  for (const value of ["nope", "", " team-portal", "TEAM-PORTAL", "constructor", "toString", "__proto__", undefined, null, 7, {}, ["team-portal"]]) {
    assert.equal(audienceForInterest(value), "other", JSON.stringify(value));
  }
});

test("audienceForPageType: the teams page is team, the leagues page is league, anything else is other", () => {
  assert.equal(audienceForPageType("teams"), "team");
  assert.equal(audienceForPageType("leagues"), "league");
  for (const value of ["home", "privacy", "book", "", "constructor", undefined, null, 3]) {
    assert.equal(audienceForPageType(value), "other", JSON.stringify(value));
  }
});

test("isAudience accepts only team, league and other", () => {
  for (const value of AUDIENCES) assert.equal(isAudience(value), true);
  for (const value of ["Team", "teams", "", "constructor", null, undefined, 1]) assert.equal(isAudience(value), false, JSON.stringify(value));
});

test("leadProps: audience from the interest, page_type and lang when valid", () => {
  assert.deepEqual(leadProps({ interest: "league-portal", pageType: "leagues", lang: "es" }), { audience: "league", page_type: "leagues", lang: "es" });
  assert.deepEqual(leadProps({ interest: "league-portal", pageType: "teams", lang: "en" }), { audience: "league", page_type: "teams", lang: "en" });
});

test("leadProps drops an unknown page_type or lang and never takes the audience from the client", () => {
  assert.deepEqual(leadProps({ interest: "team-portal", pageType: "<script>", lang: "EN" }), { audience: "team" });
  assert.deepEqual(leadProps({ interest: "team-portal", pageType: undefined, lang: undefined }), { audience: "team" });
  assert.deepEqual(leadProps({ interest: "bogus", pageType: "home", lang: "en" }), { audience: "other", page_type: "home", lang: "en" });
});

test("scheduleProps: audience from the page", () => {
  assert.deepEqual(scheduleProps({ pageType: "teams", lang: "en" }), { audience: "team", page_type: "teams", lang: "en" });
  assert.deepEqual(scheduleProps({ pageType: "leagues", lang: "es" }), { audience: "league", page_type: "leagues", lang: "es" });
  assert.deepEqual(scheduleProps({ pageType: "home", lang: "en" }), { audience: "other", page_type: "home", lang: "en" });
  assert.deepEqual(scheduleProps({ pageType: undefined, lang: undefined }), { audience: "other" });
});
