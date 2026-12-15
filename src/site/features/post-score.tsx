"use client";

import Image from "next/image";
import { CalendarBlank, Check, X } from "@phosphor-icons/react";
import { visuals } from "../shared/content";
import { Spinner, Stage, States, Window, type Act } from "../stage/kit";
import type { Locale } from "@/i18n/locales";
import { useLocale } from "../locale-context";
import { useAdminCopy } from "../stage/admin";
import { SiteHeader, useRcCopy } from "../stage/rose-city";
import "../stage/stage.css";
import r from "./reflection.module.css";
import p from "./job-scenes.module.css";

const crest = visuals.roseCityCrest;

type Save = "idle" | "saving" | "saved";
type S = { sheet: boolean; focus: "home" | "away" | null; home: string; away: string; save: Save; posted: boolean; site: boolean; live: boolean };

const START: S = { sheet: false, focus: null, home: "", away: "", save: "idle", posted: false, site: false, live: false };
const END: S = { sheet: false, focus: null, home: "2", away: "2", save: "saved", posted: true, site: true, live: true };

const script = async (a: Act<S>) => {
  await a.wait(1300);
  a.mark("edit");
  await a.click({ at: "edit", x: 0.5, y: 0.55 });
  await a.set({ sheet: true });
  await a.wait(550);
  a.mark("score");
  await a.click({ at: "home", x: 0.5, y: 0.55 });
  await a.set({ focus: "home" });
  await a.wait(320);
  await a.set({ home: "2" });
  await a.wait(420);
  await a.click({ at: "away", x: 0.5, y: 0.55 });
  await a.set({ focus: "away" });
  await a.wait(320);
  await a.set({ away: "2" });
  await a.wait(650);
  a.mark("save");
  await a.click({ at: "save", x: 0.5, y: 0.55 });
  await a.set({ focus: null, save: "saving" });
  await a.wait(700);
  await a.set({ save: "saved" });
  await a.wait(650);
  a.mark("posted");
  await a.set({ sheet: false, posted: true });
  await a.move({ x: 330, y: 300 });
  await a.wait(900);
  a.mark("site");
  await a.set({ site: true });
  // The change plays just before the page settles, so the rise and the roll read as one gesture
  await a.wait(650);
  await a.set({ live: true });
  await a.wait(3600);
};

const MAY = [
  { day: "may31", opponent: "@ AYSD D1", kind: "W", score: "5 – 3" },
  { day: "may16", opponent: "vs AMSG FC", kind: "W", score: "2 – 1" },
  { day: "may8", opponent: "@ LA Sol Athletics", kind: "L", score: "2 – 4" },
] as const;

const COPIES = {
  en: {
    addScore: "Add the score", editMatch: "Edit match · vs Montclair FC", when: "Sat, Jun 6, 2026", saveScore: "Save score",
    label: "Example: in Rose City FC's Onzio admin, staff open the June 6 match against Montclair FC, enter the score, 2 – 2, and save. The schedule shows the draw, and the club's website shows the result.",
  },
  es: {
    addScore: "Agrega el marcador", editMatch: "Editar partido · vs Montclair FC", when: "Sáb 6 jun 2026", saveScore: "Guardar marcador",
    label: "Ejemplo: en el panel de Onzio de Rose City FC, el staff abre el partido del 6 de junio contra Montclair FC, escribe el marcador, 2 – 2, y guarda. El calendario muestra el empate, y la página del club muestra el resultado.",
  },
} satisfies Record<Locale, Record<string, string>>;

function Schedule({ s }: { s: S }) {
  const a = useAdminCopy(), t = COPIES[useLocale()];
  return (
    <div className="oa-page">
      <div className="oa-main">
        <div className="oa-title">{a.schedule}</div>
        <section className="oa-month">
          <div className="oa-month__head"><span className="oa-month__name">{a.months.jun26}</span><span className="oa-month__count">{a.count(1)}</span></div>
          <div className="oa-month__rows">
            <div className={`oa-row ${p.scoreRow}`} data-posted={s.posted || undefined}>
              <span className="oa-row__date">{a.days.jun6}</span>
              <span className="oa-row__crest" />
              <span className="oa-row__who">
                <span className="oa-row__name">vs Montclair FC</span>
                <span className={`oa-row__result ${p.scoreResult}`}>
                  <span className={p.scoreMissing}>{t.addScore}</span>
                  <span className={p.scoreDone}><span className="oa-chip" data-kind="D">{a.result.D}</span>2 – 2</span>
                </span>
              </span>
              <span className="oa-edit" data-target="edit" data-cursor="pointer">{a.edit}</span>
            </div>
          </div>
        </section>
        <section className="oa-month">
          <div className="oa-month__head"><span className="oa-month__name">{a.months.may26}</span><span className="oa-month__count">{a.count(4)}</span></div>
          <div className="oa-month__rows">
            {MAY.map(match => (
              <div key={match.day} className="oa-row">
                <span className="oa-row__date">{a.days[match.day]}</span>
                <span className="oa-row__crest" />
                <span className="oa-row__who">
                  <span className="oa-row__name">{match.opponent}</span>
                  <span className="oa-row__result"><span className="oa-chip" data-kind={match.kind}>{a.result[match.kind]}</span>{match.score}</span>
                </span>
                <span className="oa-edit">{a.edit}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function ScoreCard({ s }: { s: S }) {
  const a = useAdminCopy(), t = COPIES[useLocale()];
  const side = (key: "home" | "away", label: string) => (
    <span className={p.scoreSide}>
      <span className="oa-label">{label}</span>
      <span className="oa-input" data-focus={s.focus === key || undefined} data-target={key} data-cursor="text">{s[key]}</span>
    </span>
  );
  return (
    <div className={`oa-card ${p.scoreCard}`} data-open={s.sheet || undefined}>
      <div className="oa-card__head">
        <Image className="oa-card__crest" src={crest.src} width={20} height={20} alt="" />
        <span className="oa-card__title">{t.editMatch}</span>
        <X size={14} weight="bold" className={p.scoreClose} aria-hidden="true" />
      </div>
      <p className={p.scoreWhen}><CalendarBlank size={13} aria-hidden="true" />{t.when}</p>
      <div className={p.scoreSides}>{side("home", "Rose City FC")}<span className={p.scoreDash}>–</span>{side("away", "Montclair FC")}</div>
      <span className="oa-save" data-state={s.save} data-target="save" data-cursor="pointer">
        <States
          value={s.save}
          states={{
            idle: <span className="oa-save__label">{t.saveScore}</span>,
            saving: <span className="oa-save__label"><Spinner size={14} className="oa-save__spin" />{a.saving}</span>,
            saved: <span className="oa-save__label"><Check size={15} weight="bold" aria-hidden="true" />{a.saved}</span>,
          }}
        />
      </span>
    </div>
  );
}

function Site({ live }: { live: boolean }) {
  const rc = useRcCopy();
  const swap = (
    <span className={r.swap} data-live={live || undefined}>
      <span className={r.swapFrom} aria-hidden="true">vs</span>
      <span className={r.swapTo}>2 – 2</span>
    </span>
  );
  return (
    <div className={r.window} data-site="rc">
      <div className={r.bar0}><span className={r.url}>rosecityfutbolclub.com</span></div>
      <div className={r.page}>
        <div className={r.rc}>
          <div className="rc-site">
            <SiteHeader />
            <article className="rc-match">
              <div className="rc-match__title">{rc.latest}</div>
              <div className="rc-match__date">{rc.june6}</div>
              <hr className="rc-match__rule" />
              <div className="rc-match__teams">
                <Image className="rc-match__crest" src={crest.src} width={88} height={88} alt="" />
                <span className={r.rcClock}><span className="rc-match__time">{swap}</span><span className={r.tag} data-live={live || undefined}>{rc.final}</span></span>
                <span className="rc-match__away" />
              </div>
              <div className="rc-match__venue">vs Montclair FC</div>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PostScoreScene() {
  const t = COPIES[useLocale()];
  return (
    <div role="img" aria-label={t.label} className={p.scoreFrame}>
      <div aria-hidden="true">
        <Stage<S>
          width={360}
          height={450}
          initial={START}
          poster={END}
          script={script}
          fidelity="realistic"
          cursor={{ at: { x: 330, y: 470 } }}
          className={`d8s ${p.score}`}
        >
          {s => (
            <>
              <Window url="rosecityfutbolclub.com/admin" urlShape="pill" className={p.scoreWindow} data-behind={s.site || undefined}>
                <div className={p.scorePage}><Schedule s={s} /></div>
              </Window>
              <ScoreCard s={s} />
              <div className={p.scoreSite} data-shown={s.site || undefined}><Site live={s.live} /></div>
            </>
          )}
        </Stage>
      </div>
    </div>
  );
}
