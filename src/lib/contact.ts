export const contactInterests = [
  { value: "team-portal", label: "Team website and portal" },
  { value: "league-portal", label: "League website and portal" },
  { value: "something-else", label: "Something else" },
] as const;

export const legacyContactInterests = [
  { value: "new-club-website", label: "New team website (legacy option)" },
  { value: "replace-club-website", label: "Replacing current team website (legacy option)" },
  { value: "learn-about-onzio", label: "Learning more about Onzio (legacy option)" },
  { value: "registration-forms", label: "Registration, waivers and signup forms" },
] as const;

export type ContactInterest = (typeof contactInterests)[number]["value"];

type LegacyContactInterest = (typeof legacyContactInterests)[number]["value"];

export type AcceptedContactInterest = ContactInterest | LegacyContactInterest;

export const contactInterestLabels = Object.fromEntries(
  [...contactInterests, ...legacyContactInterests].map((interest) => [interest.value, interest.label]),
) as Record<AcceptedContactInterest, string>;
