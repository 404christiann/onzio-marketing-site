import { RevealScope } from "./shared/use-reveal";
import { ByHand } from "./by-hand/by-hand";
import { OneAtATime } from "./features/one-at-a-time";
import { Nav } from "./nav";
import { MascotHero } from "./hero/mascot-hero";
import { Closing, Footer } from "./site-foot";
import { WeBuild } from "./we-build/we-build";
import type { Locale } from "./i18n";
import { LocaleProvider } from "./locale-context";
import s from "./site.module.css";
import { pageTypeAttributes } from "@/lib/tracking/page-context";

export function AudiencePage({ group, locale = "en" }: { group: "teams" | "leagues"; locale?: Locale }) {
  return (
    <LocaleProvider locale={locale}>
      <RevealScope className={s.page}>
        <Nav locale={locale} page={group} />
        <main id="top" {...pageTypeAttributes(group === "teams" ? "/teams" : "/leagues")}>
          <MascotHero group={group} />
          <OneAtATime group={group} />
          <ByHand group={group} locale={locale} />
          <WeBuild page={group} locale={locale} />
          <Closing locale={locale} interest={group === "teams" ? "team-portal" : "league-portal"} />
        </main>
        <Footer locale={locale} page={group} />
      </RevealScope>
    </LocaleProvider>
  );
}
