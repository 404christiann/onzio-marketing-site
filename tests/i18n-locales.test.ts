import { test } from "node:test";
import assert from "node:assert/strict";
import {
  alternateLanguages,
  defaultLocale,
  homeHref,
  homeSectionHref,
  isLocale,
  localeHashPath,
  localePath,
  locales,
  localeUrl,
  sitemapEntries,
  sitemapRoutes,
} from "../src/i18n/locales.ts";

const siteUrl = "https://example.com";

test("locales are en and es, with en as the default", () => {
  assert.deepEqual([...locales], ["en", "es"]);
  assert.equal(defaultLocale, "en");
});

test("alternateLanguages gives reciprocal en/es URLs with x-default on en", () => {
  const languages = alternateLanguages(siteUrl);
  assert.deepEqual(languages, {
    en: "https://example.com/",
    es: "https://example.com/es",
    "x-default": "https://example.com/",
  });
  assert.equal(languages["x-default"], languages.en);
});

test("alternateLanguages works for any path and keeps x-default on the English page", () => {
  assert.deepEqual(alternateLanguages(siteUrl, "/teams"), {
    en: "https://example.com/teams",
    es: "https://example.com/es/teams",
    "x-default": "https://example.com/teams",
  });
  assert.deepEqual(alternateLanguages(siteUrl, "/privacy-choices"), {
    en: "https://example.com/privacy-choices",
    es: "https://example.com/es/privacy-choices",
    "x-default": "https://example.com/privacy-choices",
  });
  assert.deepEqual(alternateLanguages(siteUrl, "/"), alternateLanguages(siteUrl));
});

test("sitemapRoutes lists the indexable routes: the homepage, the teams page, the privacy choices page and the leagues page", () => {
  assert.deepEqual([...sitemapRoutes], [
    "/",
    "/teams",
    "/privacy-choices",
    "/leagues",
  ]);
});

test("sitemapEntries lists each route in en then es, each pair with the same alternates and no lastModified", () => {
  const entries = sitemapEntries(siteUrl);
  assert.deepEqual(entries.map((entry) => entry.url), [
    "https://example.com/",
    "https://example.com/es",
    "https://example.com/teams",
    "https://example.com/es/teams",
    "https://example.com/privacy-choices",
    "https://example.com/es/privacy-choices",
    "https://example.com/leagues",
    "https://example.com/es/leagues",
  ]);
  const routeOf = (index: number) => sitemapRoutes[Math.floor(index / locales.length)]!;
  entries.forEach((entry, index) => {
    assert.deepEqual(entry.alternates.languages, alternateLanguages(siteUrl, routeOf(index)));
    assert.equal("lastModified" in entry, false);
  });
});

test("every sitemap entry's own URL is one of its alternates, so the pairs are reciprocal", () => {
  for (const entry of sitemapEntries(siteUrl)) {
    assert.ok(Object.values(entry.alternates.languages).includes(entry.url), entry.url);
  }
});

test("localePath maps each locale to its homepage", () => {
  assert.equal(localePath("en"), "/");
  assert.equal(localePath("es"), "/es");
});

test("localePath keeps a path in en and prefixes /es in es", () => {
  assert.equal(localePath("en", "/"), "/");
  assert.equal(localePath("es", "/"), "/es");
  assert.equal(localePath("en", "/teams"), "/teams");
  assert.equal(localePath("es", "/teams"), "/es/teams");
  assert.equal(localePath("es", "/leagues"), "/es/leagues");
  assert.equal(localePath("es", "/privacy-choices"), "/es/privacy-choices");
});

test("localePath tolerates a path without its leading slash", () => {
  assert.equal(localePath("en", "teams"), "/teams");
  assert.equal(localePath("es", "teams"), "/es/teams");
});

test("localeHashPath builds a section link in each locale", () => {
  assert.equal(localeHashPath("en", "pricing"), "/#pricing");
  assert.equal(localeHashPath("es", "pricing"), "/es#pricing");
  assert.equal(localeHashPath("es", "#faq"), "/es#faq");
  assert.equal(localeHashPath("es", "contact", "/teams"), "/es/teams#contact");
});

test("homeSectionHref is a bare hash on the homepage and the localized /#id elsewhere", () => {
  assert.equal(homeSectionHref("en", "/", "pricing"), "#pricing");
  assert.equal(homeSectionHref("es", "/", "faq"), "#faq");
  assert.equal(homeSectionHref("en", "/teams", "pricing"), "/#pricing");
  assert.equal(homeSectionHref("es", "/leagues", "faq"), "/es#faq");
  assert.equal(homeSectionHref("es", "/privacy-choices", "contact"), "/es#contact");
});

test("homeHref is the top of the page on the homepage and the localized homepage elsewhere", () => {
  assert.equal(homeHref("en", "/"), "#top");
  assert.equal(homeHref("es", "/"), "#top");
  assert.equal(homeHref("en", "/privacy-choices"), "/");
  assert.equal(homeHref("es", "/teams"), "/es");
});

test("localeUrl is the absolute URL of a path in a locale", () => {
  assert.equal(localeUrl(siteUrl, "en"), "https://example.com/");
  assert.equal(localeUrl(siteUrl, "es"), "https://example.com/es");
  assert.equal(localeUrl(siteUrl, "es", "/leagues"), "https://example.com/es/leagues");
});

test("isLocale accepts only supported locales", () => {
  assert.equal(isLocale("en"), true);
  assert.equal(isLocale("es"), true);
  for (const value of ["fr", "EN", "", " es", null, undefined, 1, {}, ["en"]]) {
    assert.equal(isLocale(value), false, `isLocale(${JSON.stringify(value)})`);
  }
});
