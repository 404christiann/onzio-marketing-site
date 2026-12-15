import { en } from "./en.ts";
import { es } from "./es.ts";
import type { Locale } from "./locales.ts";
import type { Dictionary } from "./types.ts";

const dictionaries: Record<Locale, Dictionary> = { en, es };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export {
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
} from "./locales.ts";
export type { Locale, SitePath } from "./locales.ts";
export type { LeaguesDictionary } from "./leagues/types.ts";
export type { TeamsDictionary } from "./teams/types.ts";
export type { Dictionary } from "./types.ts";
