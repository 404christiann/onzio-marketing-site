"use client";

import type { Locale } from "@/i18n/locales";
import { useLocale } from "../locale-context";
import { ADMIN_COPIES, AdminEditCard, AdminEditSheet, type Save } from "./admin";
import { Phone, Stage, type Act } from "./kit";
import { MatchTime, SiteScreen } from "./rose-city";
import "./stage.css";

type S = { kickoff: string; focus: boolean; save: Save; live: boolean; tag: boolean };

function play({ before, after }: { before: string; after: string }) {
  const start: S = { kickoff: before, focus: false, save: "idle", live: false, tag: false };
  const end: S = { kickoff: after, focus: false, save: "saved", live: true, tag: true };
  const script = async (a: Act<S>) => {
    // Time to read both screens as they are before anything moves
    await a.wait(1300);
    a.mark("edit");
    await a.click({ at: "kickoff", x: 0.36, y: 0.55 });
    await a.set({ focus: true });
    await a.wait(600);
    await a.set({ kickoff: after });
    await a.wait(1200);
    a.mark("save");
    await a.click({ at: "save", x: 0.3, y: 0.6 });
    await a.set({ focus: false, save: "saving" });
    await a.wait(700);
    await a.set({ save: "saved" });
    await a.wait(700);
    a.mark("site");
    await a.set({ live: true });
    await a.wait(900);
    await a.set({ tag: true });
    await a.wait(2400);
  };
  return { start, end, script };
}

const PLAY: Record<Locale, ReturnType<typeof play>> = { en: play(ADMIN_COPIES.en), es: play(ADMIN_COPIES.es) };

export function LandsStage({ label }: { label: string }) {
  const { start, end, script } = PLAY[useLocale()];
  return (
    <div role="img" aria-label={label} className="d8s-frame">
      <div aria-hidden="true">
        <Stage<S>
          width={460}
          height={320}
          compact={{ below: 440, width: 302, height: 344 }}
          initial={start}
          poster={end}
          script={script}
          play="once"
          fidelity="realistic"
          cursor={{ at: { wide: { x: 150, y: 300 }, compact: { x: 120, y: 330 } }, style: "touch" }}
          className="d8s d8s-lands"
        >
          {(s, _rect, layout) =>
            layout === "wide" ? (
              <>
                <Phone width={260} className="d8s-lands__admin">
                  <AdminEditSheet kickoff={s.kickoff} focus={s.focus} save={s.save} />
                </Phone>
                <Phone width={260} className="d8s-lands__site">
                  <SiteScreen time={<MatchTime live={s.live} tag={s.tag} />} />
                </Phone>
              </>
            ) : (
              <>
                <Phone width={250} className="d8s-lands__site">
                  <SiteScreen time={<MatchTime live={s.live} tag={s.tag} />} />
                </Phone>
                <div className="d8s-lands__card">
                  <AdminEditCard kickoff={s.kickoff} focus={s.focus} save={s.save} />
                </div>
              </>
            )
          }
        </Stage>
      </div>
    </div>
  );
}
