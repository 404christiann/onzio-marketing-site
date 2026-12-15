// Rose City FC's public site (rosecityfutbolclub.com, built on Onzio), redrawn as faux UI: the header and the home
// page's next-match card. Real fixture content only; no players, no photos and no sponsor artwork.
import Image from "next/image";
import type { ReactNode } from "react";
import { List } from "@phosphor-icons/react";
import type { Locale } from "@/i18n/locales";
import { visuals } from "../shared/content";
import { useLocale } from "../locale-context";
import { Bar, Roll } from "./kit";

const crest = visuals.roseCityCrest;

/**
 * The Spanish hasn't been reviewed by a native speaker yet. The kickoff keeps the compact "7:00pm": the card's display
 * time has room for six characters, and "7:00 p. m." wraps.
 */
const RC_COPIES = {
  en: {
    menu: "Menu", nextHome: "Next home match", date: "Saturday March 13", tickets: "Buy tickets", updated: "Updated",
    before: "5:30pm", after: "7:00pm", latest: "Latest result", final: "Final", june6: "Saturday June 6",
  },
  es: {
    menu: "Menú", nextHome: "Próximo partido en casa", date: "Sábado 13 de marzo", tickets: "Comprar boletos", updated: "Actualizado",
    before: "5:30pm", after: "7:00pm", latest: "Último resultado", final: "Final", june6: "Sábado 6 de junio",
  },
} satisfies Record<Locale, Record<string, string>>;

export const useRcCopy = () => RC_COPIES[useLocale()];

export function SiteHeader() {
  const t = useRcCopy();
  return (
    <header className="rc-header">
      <Image className="rc-logo" src={crest.src} width={72} height={72} alt="" />
      <span className="rc-sponsor" aria-hidden="true">
        <Bar w={34} h={18} r={9} tone={2} />
        <Bar w={70} h={9} tone={2} />
      </span>
      <span className="rc-menu">
        {t.menu}
        <List size={26} weight="bold" aria-hidden="true" />
      </span>
    </header>
  );
}

export function NextMatch({ time, target }: { time: ReactNode; target?: string }) {
  const t = useRcCopy();
  return (
    <article className="rc-match" data-target={target}>
      <div className="rc-match__title">{t.nextHome}</div>
      <div className="rc-match__date">{t.date}</div>
      <hr className="rc-match__rule" />
      <div className="rc-match__teams">
        <Image className="rc-match__crest" src={crest.src} width={88} height={88} alt="" />
        <span className="rc-match__time">{time}</span>
        {/* The opponent's crest is their own artwork, so a plain disc stands in. */}
        <span className="rc-match__away" />
      </div>
      <div className="rc-match__venue">
        Championship Stadium
        <br />
        Irvine, CA
      </div>
      <span className="rc-match__tickets">{t.tickets}</span>
      <span className="rc-match__partner" aria-hidden="true">
        <Bar w={132} h={14} r={3} tone={2} />
      </span>
    </article>
  );
}

export function MatchTime({ live, tag }: { live: boolean; tag: boolean }) {
  const t = useRcCopy();
  return (
    <span className="rc-match__clock">
      <Roll stagger={90}>{live ? t.after : t.before}</Roll>
      <span className="rc-updated" data-show={tag || undefined}>
        {t.updated}
      </span>
    </span>
  );
}

export function SiteScreen({ time, target }: { time: ReactNode; target?: string }) {
  return (
    <div className="rc-site">
      <SiteHeader />
      <NextMatch time={time} target={target} />
    </div>
  );
}
