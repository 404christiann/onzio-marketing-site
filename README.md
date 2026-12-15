# Onzio

The marketing site for [Onzio](https://onziofutbol.com), websites and an assistant for soccer teams and leagues. It is a Next.js 16 app with English pages at `/`, `/teams` and `/leagues`, and Spanish ones under `/es`.

## Run it locally

You need Node 20 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

The site runs without any keys. Without `RESEND_API_KEY` the contact form answers that email delivery isn't configured. Without `NEXT_PUBLIC_CAL_LINK`, Book a call scrolls to the contact form instead of opening the booking calendar.

## Environment variables

| Variable | What it turns on |
| --- | --- |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | Contact form delivery through Resend. The sender must be on a domain you verified in Resend. |
| `NEXT_PUBLIC_CAL_LINK`, `CAL_WEBHOOK_SECRET` | The Cal.com booking calendar behind Book a call, and the webhook at `/api/cal-webhook`. |
| `NEXT_PUBLIC_META_PIXEL_ID`, `META_CAPI_ACCESS_TOKEN`, `META_CAPI_TEST_EVENT_CODE` | Meta pixel and Conversions API events. |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | PostHog analytics. |
| `NEXT_PUBLIC_SITE_URL` | The canonical origin for metadata and the sitemap. Defaults to `https://onziofutbol.com`. |

Visitors can opt out of sharing with Meta at `/privacy-choices`. A Global Privacy Control signal counts as an opt-out.

## Where things live

- `src/app` holds the routes: an `(en)` and an `(es)` root layout, the pages, `/api/contact` and `/api/cal-webhook`, `robots.ts` and `sitemap.ts`.
- `src/site` holds the pages' components. `shared/content.ts` has most of the pages' copy in both languages.
- `src/site/mascot` and `src/site/trophy` are the animated mascots. Their READMEs describe the face API and the motion.
- `src/site/stage` draws the product scenes. `stage/kit` is a trimmed copy of Stageshow by Benji Taylor, under the MIT license in `stage/kit/LICENSE`.
- `src/i18n` holds the dictionaries, locales and metadata builders. `src/lib` holds the contact, booking and tracking logic, which the unit tests cover.

## Check a change

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Types, after generating Next's route types. |
| `npm run lint` | ESLint with Next's rules. |
| `npm run test:unit` | The unit tests in `tests/`, run by `node --test`. |
| `npm run build` | A production build. |
| `npm run test:e2e` | Contact form and booking behavior against a production build on port 3105. |

The visual check compares every page against a local recording, at 1710 by 872 and at 390 wide. For each page it compares the settled full-page picture, taken after scrolling through the page and letting a fake clock run out its timers. It also compares the text and links, and the transition and animation declarations in the stylesheets, and the home page's FAQ open and closed. It does not compare motion that script times, such as Web Animations and timers, so watch that by eye. The recording lives in `e2e/visual/__baseline__/`, which git ignores, so record one before you change anything:

```bash
npm run build
npx playwright test -c playwright.visual.config.ts --update-snapshots
```

After your change, build again and run the same command without `--update-snapshots`. Identical builds can differ by a few pixels where the mascots' eyes and a progress bar land, so each page allows 40 different pixels. Text, links and the stylesheet declarations must match exactly.
