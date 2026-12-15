import type { ContactInterest } from "../lib/contact.ts";
import type { LeaguesDictionary } from "./leagues/types.ts";
import type { TeamsDictionary } from "./teams/types.ts";

type PathCopy = {
  title: string;
  copy: string;
  link: string;
};

export type Dictionary = {
  languageName: string;
  meta: {
    title: string;
    description: string;
  };
  header: {
    primaryNavLabel: string;
    mobileNavLabel: string;
    homeLabel: string;
    openNavLabel: string;
    closeNavLabel: string;
    bookCall: string;
    links: {
      teams: string;
      leagues: string;
      pricing: string;
    };
  };
  hero: {
    title: string;
    copy: string;
    note: string;
    proof: { text: string; link: string };
    paths: { team: PathCopy; league: PathCopy };
  };
  pricing: {
    title: string;
    copy: string;
  };
  adminTour: {
    stageLabel: string;
    play: string;
    pause: string;
  };
  notFound: {
    title: string;
    text: string;
    backHome: string;
  };
  faq: {
    title: string;
    items: Array<{ question: string; answer: string }>;
  };
  contact: {
    title: string;
    intro: string;
    form: {
      ariaLabel: string;
      nameLabel: string;
      namePlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      phoneLabel: string;
      phonePlaceholder: string;
      interestLegend: string;
      interests: Record<ContactInterest, string>;
      submit: string;
      sending: string;
      consent: string;
      successTitle: string;
      successText: string;
      errorValidation: string;
      errorGeneric: string;
    };
  };
  footer: {
    homeLabel: string;
    faq: string;
    contact: string;
    roseCityFc: string;
    reel: string;
    /** Read by screen readers after an external link's text. */
    opensInNewTab: string;
    privacyChoices: string;
    /** Contains `{year}`, replaced by the current year. */
    copyright: string;
  };
  privacyChoices: {
    metaTitle: string;
    metaDescription: string;
    title: string;
    intro: string;
    optOut: string;
    gpc: string;
    backHome: string;
    toggle: {
      checking: string;
      /** Contains `{status}`, replaced by optedOut or notOptedOut. */
      statusLine: string;
      optedOut: string;
      notOptedOut: string;
      gpcNotice: string;
      optBackIn: string;
      optOutButton: string;
    };
  };
  reelSlot: {
    placeholder: string;
  };
  teams: TeamsDictionary;
  leagues: LeaguesDictionary;
};
