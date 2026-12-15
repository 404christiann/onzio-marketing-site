import type { AcceptedContactInterest } from "../contact.ts";
import { isPageType } from "./page-context.ts";
import type { PageType } from "./page-context.ts";

export const AUDIENCES = ["team", "league", "other"] as const;

export type Audience = (typeof AUDIENCES)[number];

export function isAudience(value: unknown): value is Audience {
  return typeof value === "string" && (AUDIENCES as readonly string[]).includes(value);
}

const AUDIENCE_BY_INTEREST: Record<AcceptedContactInterest, Audience> = {
  "team-portal": "team",
  "league-portal": "league",
  "registration-forms": "other",
  "something-else": "other",
  "new-club-website": "team",
  "replace-club-website": "team",
  "learn-about-onzio": "other",
};

export function audienceForInterest(interest: unknown): Audience {
  if (typeof interest !== "string" || !Object.hasOwn(AUDIENCE_BY_INTEREST, interest)) return "other";
  return AUDIENCE_BY_INTEREST[interest as AcceptedContactInterest];
}

export function audienceForPageType(pageType: unknown): Audience {
  if (pageType === "teams") return "team";
  if (pageType === "leagues") return "league";
  return "other";
}

const LANG_PATTERN = /^[a-z]{2}$/;

export type AudienceProps = { audience: Audience; page_type?: PageType; lang?: string };

function withContext(audience: Audience, pageType: unknown, lang: unknown): AudienceProps {
  const props: AudienceProps = { audience };
  if (isPageType(pageType)) props.page_type = pageType;
  if (typeof lang === "string" && LANG_PATTERN.test(lang)) props.lang = lang;
  return props;
}

export function leadProps(input: { interest: unknown; pageType: unknown; lang: unknown }): AudienceProps {
  return withContext(audienceForInterest(input.interest), input.pageType, input.lang);
}

export function scheduleProps(input: { pageType: unknown; lang: unknown }): AudienceProps {
  return withContext(audienceForPageType(input.pageType), input.pageType, input.lang);
}
