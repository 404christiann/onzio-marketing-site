import { leaguesEn } from "./leagues/en.ts";
import { teamsEn } from "./teams/en.ts";
import type { Dictionary } from "./types.ts";

export const en: Dictionary = {
  languageName: "English",
  meta: {
    title: "Run your team or league online | Onzio",
    description:
      "Onzio runs your team or league online: the website, the scores, the schedules and standings, and registration, all updated from one portal.",
  },
  header: {
    primaryNavLabel: "Primary navigation",
    mobileNavLabel: "Mobile navigation",
    homeLabel: "Onzio home",
    openNavLabel: "Open navigation",
    closeNavLabel: "Close navigation",
    bookCall: "Book a call",
    links: {
      teams: "Teams",
      leagues: "Leagues",
      pricing: "Pricing",
    },
  },
  hero: {
    title: "Run your team or league online.",
    copy: "Onzio gives you a website and one portal to post scores, update schedules and standings, and take registrations. No developer needed.",
    note: "15 minutes. We quote your plan on the call.",
    proof: { text: "Rose City FC runs on Onzio.", link: "See the site" },
    paths: {
      team: { title: "For teams", copy: "A team website your staff updates in minutes.", link: "See teams" },
      league: { title: "For leagues", copy: "One website for every team, the schedule, standings, sign-ups and playoffs.", link: "See leagues" },
    },
  },
  pricing: {
    title: "Pricing",
    copy: "One monthly plan, no contract. Every plan includes your website, hosting, the admin portal and updates. We quote it on a short call, based on what your team or league needs.",
  },
  adminTour: {
    stageLabel: "Illustration: Rose City FC's Onzio admin next to its public website. Add a match. Names and numbers are made up.",
    play: "Play",
    pause: "Pause",
  },
  notFound: {
    title: "Page not found",
    text: "The page you're looking for doesn't exist or has moved.",
    backHome: "Back to home",
  },
  faq: {
    title: "Questions",
    items: [
      {
        question: "How much does Onzio cost?",
        answer: "One monthly plan, quoted on a short call. It includes your website, hosting, the admin portal and updates.",
      },
      {
        question: "Do I need my own domain?",
        answer: "Bring your own, or we'll help you get one.",
      },
      {
        question: "Can our staff update the website?",
        answer: "Yes. Approved team or league staff post scores, change the schedule, update standings and the roster, and publish news from the Onzio portal. No developer needed.",
      },
      {
        question: "Is it month-to-month?",
        answer: "Yes. There is no annual commitment. If you cancel before the next renewal, your access continues through the period you already paid for.",
      },
      {
        question: "Does Onzio handle registration and payments?",
        answer: "Yes. Create registration forms, collect waivers and player details, and take payments through your own Stripe account. Leagues can also issue player ID cards. Your existing registration links can stay where they are.",
      },
    ],
  },
  contact: {
    title: "Tell us about your team or league.",
    intro: "Share a few details and we'll set up a short call.",
    form: {
      ariaLabel: "Team or league inquiry",
      nameLabel: "Name",
      namePlaceholder: "Your name",
      emailLabel: "Email",
      emailPlaceholder: "you@yourteam.com",
      phoneLabel: "Phone number",
      phonePlaceholder: "(555) 123-4567",
      interestLegend: "What are you interested in?",
      interests: {
        "team-portal": "Team website and portal",
        "league-portal": "League website and portal",
        "something-else": "Something else",
      },
      submit: "Send inquiry",
      sending: "Sending inquiry…",
      consent: "By submitting, you agree that Onzio may contact you about your inquiry.",
      successTitle: "Thanks for reaching out.",
      successText: "Your inquiry has been sent. We'll be in contact soon.",
      errorValidation: "Please complete every field with valid information.",
      errorGeneric: "Your inquiry could not be sent. Please try again.",
    },
  },
  footer: {
    homeLabel: "Onzio home",
    faq: "FAQ",
    contact: "Contact",
    roseCityFc: "Rose City FC site",
    reel: "Watch the reel",
    opensInNewTab: "(opens in a new tab)",
    privacyChoices: "Do not sell or share my personal information",
    copyright: "© {year} Onzio",
  },
  privacyChoices: {
    metaTitle: "Privacy choices · Onzio",
    metaDescription: "Choose whether Onzio shares information about your visits and contact form with Meta, and how we count site visits with PostHog.",
    title: "Privacy choices",
    intro:
      "When these tools are turned on, Onzio may share information about how you browse this site and when you send the contact form with Meta, to measure our ads, and with PostHog, to understand how the site is used.",
    optOut:
      "You can opt out of this sharing here. Opting out stops sharing with Meta from this browser. We still count basic site visits with PostHog, without session recordings and without your name, email, or phone number.",
    gpc: "If your browser sends a Global Privacy Control signal, we treat it as an opt-out automatically.",
    backHome: "Back to Onzio",
    toggle: {
      checking: "Checking your current choice…",
      statusLine: "Current status: {status}",
      optedOut: "Opted out",
      notOptedOut: "Not opted out",
      gpcNotice:
        "Your browser is sending a Global Privacy Control signal. We honor it automatically, so we do not share your data with Meta while it is on.",
      optBackIn: "Opt back in",
      optOutButton: "Opt out of sharing",
    },
  },
  reelSlot: {
    placeholder: "Reel clip placeholder",
  },
  teams: teamsEn,
  leagues: leaguesEn,
};
