"use client";

import type { Locale } from "@/i18n/locales";
import { useLocale } from "../locale-context";
import { Phone, Stage, type Act } from "./kit";
import { MatchTime, SiteScreen } from "./rose-city";
import "./stage.css";

type S = { live: boolean; tag: boolean };

const script = async (a: Act<S>) => {
  // Time to read the card as it was before anything moves
  await a.wait(1800);
  a.mark("roll");
  await a.set({ live: true });
  await a.wait(900);
  a.mark("tag");
  await a.set({ tag: true });
  await a.wait(2400);
};

const LABELS: Record<Locale, string> = {
  en: "Rose City FC's website on a phone: the next home match against TFT FC on Saturday March 13 updates from 5:30pm to 7:00pm.",
  es: "La página de Rose City FC en un celular: el próximo partido en casa contra TFT FC, el sábado 13 de marzo, cambia de 5:30 p. m. a 7:00 p. m.",
};

export function RoseCitySitePhone({ label, className, height = 410 }: { label?: string; className?: string; height?: number }) {
  const locale = useLocale();
  return (
    <div role="img" aria-label={label ?? LABELS[locale]} className={className}>
      <div aria-hidden="true">
        <Stage<S>
          width={340}
          height={height}
          initial={{ live: false, tag: false }}
          poster={{ live: true, tag: true }}
          script={script}
          play="once"
          fill
          fidelity="realistic"
          className="d8s d8s-step"
        >
          {s => (
            <Phone width={292} className="d8s-step__phone">
              <SiteScreen time={<MatchTime live={s.live} tag={s.tag} />} />
            </Phone>
          )}
        </Stage>
      </div>
    </div>
  );
}
