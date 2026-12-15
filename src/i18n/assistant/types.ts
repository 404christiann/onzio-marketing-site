export type AssistantTeam = { name: string; mark: string; color: string; logo?: string };

export type AssistantChange = {
  team?: AssistantTeam;
  icon?: "calendar" | "users" | "form" | "waiver" | "cup" | "website";
  title: string;
  detail: string;
  before?: string;
  after: string;
};

export type AssistantCard = { title: string; sub: string; rows: AssistantChange[]; apply: string; applied: string };

export type AssistantStep = { doing: string; done: string };

export type AssistantQuestion = {
  /** The same on EN and ES: sent with the assistant_question event. */
  id: string;
  chip: string;
  question: string;
  steps: [AssistantStep, AssistantStep];
  answer: string;
  card: AssistantCard;
};

export type AssistantAudience = "team" | "league";

export type AssistantDictionary = {
  heading: string;
  title: string;
  /** Names the Teams | Leagues switch for screen readers. */
  switchLabel: string;
  audiences: Record<AssistantAudience, string>;
  /** Names the group of suggestion chips for screen readers. */
  chipsLabel: string;
  startOver: string;
  greeting: string;
  placeholder: string;
  thinking: string;
  cancel: string;
  scripts: Record<AssistantAudience, { name: string; questions: AssistantQuestion[] }>;
};
