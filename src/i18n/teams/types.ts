export type TeamsDictionary = {
  meta: {
    title: string;
    description: string;
  };
  hero: {
    title: string;
    copy: string;
    note: string;
    caption: string;
    phoneAlt: string;
  };
  features: {
    title: string;
    items: Array<{ title: string; text: string }>;
  };
  scorePosting: {
    title: string;
    copy: string;
  };
  close: {
    title: string;
    leaguesPrompt: string;
    leaguesLink: string;
  };
};
