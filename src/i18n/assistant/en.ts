import type { AssistantDictionary, AssistantTeam } from "./types.ts";

// The Teams script uses Rose City FC, its crest and its real fixtures as example data. The people in it are made up.
const roseCity: AssistantTeam = { name: "Rose City FC", mark: "RC", color: "#111111", logo: "/images/rose-city/crest.webp" };

// The Leagues script uses a made-up league. Its crests are credited in public/images/assistant/crests/CREDITS.md.
const crest = (slug: string) => `/images/assistant/crests/${slug}.svg`;
const rangers: AssistantTeam = { name: "Eastside Rangers", mark: "ER", color: "#1B3A8C", logo: crest("eastside-rangers") };
const united: AssistantTeam = { name: "Valley United", mark: "VU", color: "#7A1F2B", logo: crest("valley-united") };
const halcones: AssistantTeam = { name: "Halcones FC", mark: "H", color: "#111827", logo: crest("halcones-fc") };

const SUB = "Review, then apply to your public site.";
const APPLY = "Apply";
const APPLIED = "Applied";

export const assistantEn: AssistantDictionary = {
  heading: "Ask Onzio anything about your season.",
  title: "Onzio Assistant",
  switchLabel: "Show examples for",
  audiences: { team: "Teams", league: "Leagues" },
  chipsLabel: "Things to try",
  startOver: "Start over",
  greeting: "What changed this week?",
  placeholder: "Tell Onzio what changed…",
  thinking: "Thinking",
  cancel: "Cancel",
  scripts: {
    team: {
      name: "Rose City FC",
      questions: [
        {
          id: "team_roster",
          chip: "Update the roster",
          question: "Add Mateo Ríos, number 14, midfielder. Move Leo Vargas to the reserves.",
          steps: [{ doing: "Checking number 14", done: "Number 14 is free" }, { doing: "Updating the roster page", done: "Roster page ready" }],
          answer: "Here's the update: Mateo Ríos joins as number 14, and Leo Vargas moves to the reserves.",
          card: {
            title: "2 changes ready",
            sub: SUB,
            rows: [
              { icon: "users", title: "Mateo Ríos", detail: "Midfielder", before: "New", after: "#14" },
              { icon: "users", title: "Leo Vargas", detail: "Forward", before: "First team", after: "Reserves" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "team_schedule",
          chip: "Move a game",
          question: "Move Saturday's game against TFT FC to 7:00 PM.",
          steps: [{ doing: "Checking Championship Stadium", done: "The stadium is free at 7:00 PM" }, { doing: "Updating the schedule", done: "Schedule ready" }],
          answer: "Here's the update: Saturday's game against TFT FC moves to 7:00 PM.",
          card: {
            title: "2 changes ready",
            sub: SUB,
            rows: [
              { team: roseCity, title: "Schedule", detail: "vs TFT FC, Saturday", before: "5:30 PM", after: "7:00 PM" },
              { icon: "website", title: "Homepage", detail: "Next home match", before: "5:30 PM", after: "7:00 PM" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "team_registration",
          chip: "Open registration",
          question: "Open spring registration until March 1.",
          steps: [{ doing: "Building the spring form", done: "Spring form ready" }, { doing: "Adding a Register button", done: "Register button ready" }],
          answer: "Here's the update: spring registration opens today and closes March 1.",
          card: {
            title: "3 changes ready",
            sub: SUB,
            rows: [
              { icon: "form", title: "Registration", detail: "Spring season", before: "Closed", after: "Open" },
              { icon: "calendar", title: "Deadline", detail: "Spring season", before: "None", after: "March 1" },
              { icon: "website", title: "Homepage", detail: "Register button", before: "Hidden", after: "Shown" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "team_tryouts",
          chip: "Create a tryout form",
          question: "Create a sign-up form for the open tryout on April 4.",
          steps: [{ doing: "Building the tryout form", done: "Tryout form built" }, { doing: "Adding name, age and position", done: "3 fields added" }],
          answer: "Here's the form: players sign up with their name, age and position.",
          card: {
            title: "2 changes ready",
            sub: SUB,
            rows: [
              { icon: "form", title: "Tryout form", detail: "Open tryout, April 4", before: "New", after: "Ready" },
              { icon: "website", title: "Website", detail: "Tryouts page", before: "Hidden", after: "Shown" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "team_waivers",
          chip: "Send waivers",
          question: "Send the 2027 waiver to everyone who hasn't signed.",
          steps: [{ doing: "Checking 18 waivers", done: "15 of 18 signed" }, { doing: "Finding who is missing", done: "3 players missing" }],
          answer: "Here's the list: three players still need to sign. Each one gets a reminder.",
          card: {
            title: "3 reminders ready",
            sub: "Review, then send.",
            rows: [
              { icon: "waiver", title: "J. Castillo", detail: "Not opened", after: "Remind" },
              { icon: "waiver", title: "M. Nguyen", detail: "Opened, not signed", after: "Remind" },
              { icon: "waiver", title: "T. Brooks", detail: "Sent yesterday", after: "Remind" },
            ],
            apply: "Send",
            applied: "Sent",
          },
        },
      ],
    },
    league: {
      name: "Valley Sunday League",
      questions: [
        {
          id: "league_tournament_setup",
          chip: "Set up a tournament",
          question: "Set up a summer tournament: eight teams, two groups, starting July 12.",
          steps: [{ doing: "Drawing two groups of four", done: "2 groups drawn" }, { doing: "Building the schedule", done: "15 games scheduled" }],
          answer: "Here's the Summer Cup: two groups of four and 15 games, starting July 12.",
          card: {
            title: "Summer Cup ready",
            sub: "Review, then publish to your public site.",
            rows: [
              { icon: "cup", title: "Summer Cup", detail: "8 teams, 2 groups", before: "New", after: "Ready" },
              { icon: "calendar", title: "Schedule", detail: "July 12 to August 2", after: "15 games" },
              { icon: "website", title: "Website", detail: "Tournament page", before: "Hidden", after: "Shown" },
            ],
            apply: "Publish",
            applied: "Published",
          },
        },
        {
          id: "league_tournament_result",
          chip: "Enter a cup result",
          question: "Summer Cup: Halcones beat Pinos 2-1.",
          steps: [{ doing: "Recalculating Group A", done: "Group A recalculated" }, { doing: "Updating the tournament page", done: "Tournament page ready" }],
          answer: "Here's the update: Halcones FC go top of Group A.",
          card: {
            title: "2 changes ready",
            sub: SUB,
            rows: [
              { team: halcones, title: "Result", detail: "Halcones FC vs Unión Pinos", before: "Pending", after: "2-1" },
              { team: halcones, title: "Group A table", detail: "Halcones FC", before: "2nd", after: "1st" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "league_schedule",
          chip: "Move a game",
          question: "Move Sunday's 2pm game to 4pm.",
          steps: [{ doing: "Finding a 4 PM slot on Sunday", done: "4 PM on Sunday is free" }, { doing: "Updating the schedule page", done: "Schedule page ready" }],
          answer: "Here's the update: Sunday's game moves to 4:00 PM on your website.",
          card: {
            title: "2 changes ready",
            sub: SUB,
            rows: [
              { icon: "calendar", title: "Schedule", detail: "Lakeview SC vs Northgate City", before: "2:00 PM", after: "4:00 PM" },
              { icon: "website", title: "Website", detail: "Schedule page", before: "2:00 PM", after: "4:00 PM" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "league_standings",
          chip: "Enter a league score",
          question: "Rangers beat United 3-1.",
          steps: [{ doing: "Recalculating standings", done: "Recalculated standings" }, { doing: "Updating the table on your website", done: "Table ready" }],
          answer: "Here's the update: Eastside Rangers move up to 2nd.",
          card: {
            title: "3 changes ready",
            sub: SUB,
            rows: [
              { team: rangers, title: "Result", detail: "Rangers vs United", before: "Pending", after: "3-1" },
              { team: rangers, title: "Standings", detail: "Eastside Rangers", before: "4th", after: "2nd" },
              { team: united, title: "Standings", detail: "Valley United", before: "2nd", after: "3rd" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
      ],
    },
  },
};
