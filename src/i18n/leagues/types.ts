export type LeagueSectionCopy = {
  name: string;
  headline: string;
  body: string;
};

export type LeaguesDictionary = {
  meta: {
    title: string;
    description: string;
  };
  hook: LeagueSectionCopy & { cta: string };
  hub: LeagueSectionCopy;
  setup: LeagueSectionCopy;
  announcements: LeagueSectionCopy;
  assistant: LeagueSectionCopy & { example: string };
  close: LeagueSectionCopy & { cta: string };
  contact: {
    title: string;
    intro: string;
  };
};
