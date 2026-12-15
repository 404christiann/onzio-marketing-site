import { test } from "node:test";
import assert from "node:assert/strict";
import { localePath, locales, sitemapRoutes } from "../src/i18n/locales.ts";
import type { SitePath } from "../src/i18n/locales.ts";
import {
  PAGE_TYPES,
  isPageType,
  pageTypeAttributes,
  pageTypeForPath,
  parsePageContext,
  readPageContext,
} from "../src/lib/tracking/page-context.ts";
import type { PageContextSource } from "../src/lib/tracking/page-context.ts";

const expected: Record<SitePath, string> = {
  "/": "home",
  "/teams": "teams",
  "/leagues": "leagues",
  "/privacy-choices": "privacy",
};

test("pageTypeForPath maps each locale-neutral SitePath", () => {
  for (const [path, pageType] of Object.entries(expected)) {
    assert.equal(pageTypeForPath(path as SitePath), pageType, path);
  }
});

test("page_type is the same on the EN and ES page of every route", () => {
  for (const path of sitemapRoutes) {
    assert.ok(Object.hasOwn(expected, path), `${path} is mapped`);
    for (const locale of locales) {
      assert.equal(pageTypeAttributes(path)["data-page-type"], expected[path], `${locale} ${localePath(locale, path)}`);
    }
  }
});

test("every sitemap route has a page_type, and every page_type is one of the allowed values", () => {
  for (const path of sitemapRoutes) assert.ok(isPageType(pageTypeForPath(path)), path);
  assert.deepEqual([...PAGE_TYPES], ["home", "teams", "leagues", "privacy"]);
});

test("pageTypeForPath throws for a path nobody mapped instead of guessing", () => {
  assert.throws(() => pageTypeForPath("/pricing" as SitePath));
});

test("isPageType accepts only the allowed values", () => {
  for (const value of PAGE_TYPES) assert.equal(isPageType(value), true);
  for (const value of ["book", "Home", "", " teams", "teams ", "constructor", "__proto__", 1, null, undefined, {}, ["home"]]) {
    assert.equal(isPageType(value), false, JSON.stringify(value));
  }
});

test("parsePageContext keeps valid values and drops the rest", () => {
  assert.deepEqual(parsePageContext({ pageType: "teams", lang: "es" }), { page_type: "teams", lang: "es" });
  assert.deepEqual(parsePageContext({ pageType: "nope", lang: "fr" }), {});
  assert.deepEqual(parsePageContext({ pageType: "home" }), { page_type: "home" });
  assert.deepEqual(parsePageContext({ lang: "en" }), { lang: "en" });
  assert.deepEqual(parsePageContext({}), {});
});

function fakeSource(attribute: string | null, lang: string | undefined): PageContextSource {
  return {
    querySelector: (selector) => (selector === "[data-page-type]" && attribute !== null ? { getAttribute: (name) => (name === "data-page-type" ? attribute : null) } : null),
    documentElement: { lang },
  };
}

test("readPageContext reads data-page-type and <html lang>", () => {
  assert.deepEqual(readPageContext(fakeSource("leagues", "es")), { page_type: "leagues", lang: "es" });
  assert.deepEqual(readPageContext(fakeSource("home", "en")), { page_type: "home", lang: "en" });
});

test("readPageContext leaves out what the page does not say or says wrongly", () => {
  assert.deepEqual(readPageContext(fakeSource(null, "en")), { lang: "en" });
  assert.deepEqual(readPageContext(fakeSource("hacked", "xx")), {});
  assert.deepEqual(readPageContext(undefined), {});
  assert.deepEqual(readPageContext({ querySelector: () => { throw new Error("boom"); }, documentElement: null }), {});
});
