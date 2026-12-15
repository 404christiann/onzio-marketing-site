import { homeSectionHref, localePath, type Locale, type SitePath } from "@/i18n/locales";

export type { Locale };

export type PageName = "home" | "teams" | "leagues" | "privacy-choices";

const sitePaths: Record<PageName, SitePath> = {
  home: "/",
  teams: "/teams",
  leagues: "/leagues",
  "privacy-choices": "/privacy-choices",
};

export function pagePath(locale: Locale, page: PageName = "home", hash?: string): string {
  const path = localePath(locale, sitePaths[page]);
  return hash ? `${path}#${hash.replace(/^#/, "")}` : path;
}

/** A link to a section of the home page, from the page being rendered. The 404 has no page. */
export function homeSection(locale: Locale, from: PageName | undefined, id: string): string {
  return homeSectionHref(locale, from && sitePaths[from], id);
}
