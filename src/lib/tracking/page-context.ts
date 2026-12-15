import { isLocale } from "../../i18n/locales.ts";
import type { Locale, SitePath } from "../../i18n/locales.ts";

export const PAGE_TYPES = ["home", "teams", "leagues", "privacy"] as const;

export type PageType = (typeof PAGE_TYPES)[number];

export function isPageType(value: unknown): value is PageType {
  return typeof value === "string" && (PAGE_TYPES as readonly string[]).includes(value);
}

export function pageTypeForPath(path: SitePath): PageType {
  switch (path) {
    case "/":
      return "home";
    case "/teams":
      return "teams";
    case "/leagues":
      return "leagues";
    case "/privacy-choices":
      return "privacy";
    default: {
      const unmapped: never = path;
      throw new Error(`No page_type for ${String(unmapped)}`);
    }
  }
}

const PAGE_TYPE_ATTRIBUTE = "data-page-type";

export function pageTypeAttributes(path: SitePath): { "data-page-type": PageType } {
  return { [PAGE_TYPE_ATTRIBUTE]: pageTypeForPath(path) };
}

export type PageContext = { page_type?: PageType; lang?: Locale };

export function parsePageContext(input: { pageType?: unknown; lang?: unknown }): PageContext {
  const context: PageContext = {};
  if (isPageType(input.pageType)) context.page_type = input.pageType;
  if (isLocale(input.lang)) context.lang = input.lang;
  return context;
}

export type PageContextSource = {
  querySelector(selector: string): { getAttribute(name: string): string | null } | null;
  documentElement: { lang?: string } | null;
};

export function readPageContext(source: PageContextSource | undefined): PageContext {
  try {
    if (!source) return {};
    return parsePageContext({
      pageType: source.querySelector(`[${PAGE_TYPE_ATTRIBUTE}]`)?.getAttribute(PAGE_TYPE_ATTRIBUTE),
      lang: source.documentElement?.lang,
    });
  } catch {
    return {};
  }
}
