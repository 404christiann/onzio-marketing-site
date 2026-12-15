import Image from "next/image";
import { captures } from "./shared/captures";
import { getContent, visuals, type SiteContent } from "./shared/content";
import { RevealScope } from "./shared/use-reveal";
import soccerPlayer from "./assets/soccer-player.png";
import trophy from "./assets/trophy.png";
import { ChatSlot } from "./chat/chat-slot";
import { chatDictionaryFor } from "./chat/script";
import type { Locale } from "./i18n";
import { LocaleProvider } from "./locale-context";
import { Nav } from "./nav";
import { How } from "./how";
import { Pill } from "./pill";
import { Closing, Footer } from "./site-foot";
import { LandsStage } from "./stage/lands-stage";
import { LeagueSitePhone } from "./stage/league-phone";
import { ProofStage } from "./stage/proof-stage";
import { WeBuild } from "./we-build/we-build";
import { Faq } from "./faq";
import s from "./site.module.css";
import { pageTypeAttributes } from "@/lib/tracking/page-context";
import { buyerCardClick } from "@/lib/tracking/posthog-only";
import { viewContentAttributes } from "@/lib/tracking/view-content";

const css = (vars: Record<string, string | number>) => vars as React.CSSProperties;

function Badge({ icon }: { icon: typeof soccerPlayer }) {
  return (
    <span className={s.badge} aria-hidden="true">
      <Image src={icon} alt="" width={56} height={56} />
    </span>
  );
}

function Hero({ t, locale }: { t: SiteContent; locale: Locale }) {
  const { hero } = t;
  return (
    <section className={s.hero} aria-labelledby="site-hero">
      <div className={s.heroStage} aria-hidden="true">
        <Image className={s.photo} src={captures.pitchGoal.src} alt="" fill priority sizes="100vw" placeholder="blur" />
        <span className={s.scrim} />
      </div>

      <div className={`${s.wrap} ${s.heroGrid}`}>
        <div className={s.heroText}>
          <h1 className={s.h1} id="site-hero" data-reveal>{hero.headline}</h1>
          <p className={s.sub} data-reveal style={css({ "--i": 1 })}>{hero.subhead}</p>
          <div className={s.ctas} data-reveal style={css({ "--i": 2 })}>
            <Pill href="#contact" variant="pop" bookCall>{hero.primaryCta}</Pill>
          </div>
          <p className={s.heroNote} data-reveal style={css({ "--i": 2 })}>{hero.note}</p>
        </div>

        {/* The h2 is for screen readers. */}
        <section className={`${s.chatWrap} ${s.chat}`} id="ask-onzio" aria-labelledby="ask-onzio-title">
          <h2 className={s.srOnly} id="ask-onzio-title">{chatDictionaryFor(locale).heading}</h2>
          <ChatSlot noteClassName={s.chatNote} note={hero.chatNote} />
        </section>
      </div>
    </section>
  );
}

function Lands({ t }: { t: SiteContent }) {
  const { lands } = t;
  return (
    <section className={s.section} id="where-it-lands" aria-labelledby="site-lands">
      <div className={s.wrapCards}>
        <h2 className={`${s.h2} ${s.center}`} id="site-lands" data-reveal>{lands.headline}</h2>
        <div className={s.lands}>
          <article className={s.lcard} data-tone="teams" data-reveal>
            <div className={s.lText}>
              <Badge icon={soccerPlayer} />
              <h3 className={s.lTitle}>{lands.teams.title}</h3>
              <p className={s.lBody}>{lands.teams.body}</p>
              <Pill href={lands.teams.link.href} variant="white" track={buyerCardClick("team")}>{lands.teams.link.label}</Pill>
            </div>
            <div className={s.lInset}>
              <LandsStage label={lands.teams.stageLabel} />
            </div>
          </article>

          <article className={s.lcard} data-tone="leagues" data-reveal style={css({ "--i": 1 })}>
            <div className={s.lText}>
              <Badge icon={trophy} />
              <h3 className={s.lTitle}>{lands.leagues.title}</h3>
              <p className={s.lBody}>{lands.leagues.body}</p>
              <Pill href={lands.leagues.link.href} variant="white" track={buyerCardClick("league")}>{lands.leagues.link.label}</Pill>
            </div>
            <div className={s.lInset}>
              <LeagueSitePhone className={s.lPhone} />
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function Proof({ t }: { t: SiteContent }) {
  const { proof } = t;
  return (
    <section className={`${s.wrap} ${s.section} ${s.ledger}`} aria-labelledby="site-proof">
      <div className={s.rail} data-reveal>
        <span className={s.crest}>
          <Image src={visuals.roseCityCrest.src} width={visuals.roseCityCrest.width} height={visuals.roseCityCrest.height} alt={proof.crestAlt} />
        </span>
        <h2 className={s.h2} id="site-proof">{proof.headline}</h2>
      </div>
      <div className={s.proof} data-reveal style={css({ "--i": 1 })}>
        <p className={s.lede}>{proof.body}</p>
        <div>
          <Pill href={proof.link.href} external newTabNote={t.footer.opensInNewTab}>{proof.link.label}</Pill>
        </div>
        <figure className={s.proofShot}>
          <ProofStage label={proof.stageLabel} />
        </figure>
      </div>
    </section>
  );
}

function Pricing({ t }: { t: SiteContent }) {
  const { pricing } = t;
  return (
    <section className={`${s.wrap} ${s.section} ${s.ledger}`} id="pricing" aria-labelledby="site-pricing" {...viewContentAttributes("pricing")}>
      <div className={s.rail} data-reveal>
        <h2 className={s.h2} id="site-pricing">{pricing.headline}</h2>
      </div>
      <div className={s.pricing} data-reveal style={css({ "--i": 1 })}>
        <p className={s.lede}>{pricing.body}</p>
        <div><Pill href="#contact" variant="pop" bookCall>{pricing.cta}</Pill></div>
      </div>
    </section>
  );
}

export function HomePage({ locale }: { locale: Locale }) {
  const t = getContent(locale);
  return (
    <LocaleProvider locale={locale}>
      <RevealScope className={s.page}>
        <Nav locale={locale} page="home" />
        <main id="top" {...pageTypeAttributes("/")}>
          <Hero t={t} locale={locale} />
          <How locale={locale} />
          <Lands t={t} />
          <WeBuild page="home" locale={locale} />
          <Proof t={t} />
          <Pricing t={t} />
          <Faq headline={t.faq.headline} items={t.faq.items} />
          <Closing locale={locale} interest="something-else" />
        </main>
        <Footer locale={locale} page="home" />
      </RevealScope>
    </LocaleProvider>
  );
}
