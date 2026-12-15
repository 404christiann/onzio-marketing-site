export const locales = ["en", "es"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export type SitePath = "/" | "/teams" | "/leagues" | "/privacy-choices";

export const sitemapRoutes: readonly SitePath[] = [
  "/",
  "/teams",
  "/privacy-choices",
  "/leagues",
];

export function localePath(locale: Locale, path: string = "/"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (locale === defaultLocale) return normalized;
  return normalized === "/" ? "/es" : `/es${normalized}`;
}

export function localeHashPath(locale: Locale, hash: string, path: string = "/"): string {
  return `${localePath(locale, path)}#${hash.replace(/^#/, "")}`;
}

/**
 * On the homepage this is a bare "#id", which stays on the same document even when the URL has a query string (ad
 * landings do), so the click scrolls instead of reloading and firing a second PageView.
 */
export function homeSectionHref(locale: Locale, current: SitePath | undefined, id: string): string {
  return current === "/" ? `#${id.replace(/^#/, "")}` : localeHashPath(locale, id);
}

export function homeHref(locale: Locale, current: SitePath): string {
  return current === "/" ? "#top" : localePath(locale);
}

export function localeUrl(siteUrl: string, locale: Locale, path: string = "/"): string {
  return `${siteUrl}${localePath(locale, path)}`;
}

export function alternateLanguages(siteUrl: string, path: string = "/"): Record<string, string> {
  return {
    en: localeUrl(siteUrl, "en", path),
    es: localeUrl(siteUrl, "es", path),
    "x-default": localeUrl(siteUrl, defaultLocale, path),
  };
}

export function sitemapEntries(siteUrl: string): Array<{ url: string; alternates: { languages: Record<string, string> } }> {
  return sitemapRoutes.flatMap((path) => {
    const languages = alternateLanguages(siteUrl, path);
    return locales.map((locale) => ({ url: localeUrl(siteUrl, locale, path), alternates: { languages } }));
  });
}
