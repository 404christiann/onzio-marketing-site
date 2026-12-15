"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, CalendarBlank, Check, ClipboardText, CreditCard, Eye, Lock, FileText, Globe, Trophy, User, UsersThree, type Icon } from "@phosphor-icons/react";
import type { AssistantCard } from "@/i18n/assistant";
import { Crest } from "../assistant/cards";
import { cardNoun, ASSISTANT_COPIES } from "../assistant/script";
import { useLocale } from "../locale-context";
import { CHAT_COPIES } from "./copy";
import { CardPreview } from "./card-preview";
import type { Payment, Preview } from "./script";
import s from "./chat.module.css";

type RowIcon = NonNullable<AssistantCard["rows"][number]["icon"]>;
const ICON: Record<RowIcon, Icon> = { calendar: CalendarBlank, users: UsersThree, form: ClipboardText, waiver: FileText, cup: Trophy, website: Globe };
const ROW_ICON: Record<RowIcon, Icon> = { ...ICON, users: User };

function GreenCheck({ size, label }: { size: number; label?: string }) {
  return (
    <span className={s.greenCheck} style={{ width: size, height: size }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Check size={Math.round(size * 0.58)} weight="bold" />
    </span>
  );
}

export function ApprovalCard({ card, cancel, payment, preview, apply = false }: { card: AssistantCard; cancel: string; payment?: Payment; preview?: Preview; apply?: boolean }) {
  const [included, setIncluded] = useState(() => card.rows.map(() => true));
  const [applied, setAppliedState] = useState(false);
  const [popped, setPopped] = useState(false);
  const setApplied = (on: boolean) => { setAppliedState(on); setPopped(on); };
  const [pressed, setPressed] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (formOpen) formRef.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [formOpen]);
  const locale = useLocale();
  const CHAT_COPY = CHAT_COPIES[locale], ASSISTANT_COPY = ASSISTANT_COPIES[locale];
  const noun = cardNoun(card, locale);
  const total = card.rows.length;
  const count = included.filter(Boolean).length;
  const HeadIcon = ICON[card.rows[0]?.icon ?? "website"];

  useEffect(() => {
    if (!apply) return;
    const press = window.setTimeout(() => setPressed(true), 0);
    const done = window.setTimeout(() => { setPressed(false); setApplied(true); }, 240);
    return () => { clearTimeout(press); clearTimeout(done); };
  }, [apply]);

  const toggle = (index: number, on: boolean) => setIncluded(previous => previous.map((value, i) => (i === index ? on : value)));

  return (
    <div className={s.card} data-applied={applied || undefined} data-pop={applied && popped ? "glowAll" : undefined}>
      <div className={s.cardHead}>
        <span className={s.cardTile}><HeadIcon size={20} /></span>
        <div className={s.cardTitles}>
          <p className={s.cardTitle}>{card.title}</p>
          <p className={s.cardSub}>{card.sub}</p>
        </div>
        <span className={s.status} data-ok={applied || undefined}>
          <span aria-hidden={applied || undefined}>{CHAT_COPY.pending}</span>
          <span aria-hidden={!applied || undefined}>{card.applied}</span>
        </span>
      </div>

      <ul className={s.rows}>
        {card.rows.map((row, index) => {
          const RowIcon = ROW_ICON[row.icon ?? "website"];
          return (
            <li key={`${row.title}${row.detail}`} className={s.row} data-off={!included[index] || undefined} style={{ "--i": index } as CSSProperties}>
              <label className={s.rowLabel}>
                <span className={s.rowTile}>{row.team ? <Crest team={row.team} size={20} /> : <RowIcon size={18} />}</span>
                <span className={s.rowText}>
                  <span className={s.rowName}><b>{row.title}</b><span className={s.rowDetail}>{row.detail}</span></span>
                  <span className={s.rowChange}>
                    {row.before ? <><span className={s.chip} data-was>{row.before}</span><ArrowRight size={14} aria-hidden="true" /></> : null}
                    <span className={s.chip}>{row.after}</span>
                  </span>
                </span>
                <span className={s.check}>
                  <input
                    type="checkbox" checked={included[index]} disabled={applied} aria-label={ASSISTANT_COPY.include(row.title)}
                    onChange={event => toggle(index, event.currentTarget.checked)}
                  />
                  <Check size={13} weight="bold" aria-hidden="true" />
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {preview ? <CardPreview preview={preview} /> : null}

      {payment ? (
        <div className={s.payment}>
          <p className={s.paymentHead}>{CHAT_COPY.payment}</p>
          <div className={s.paymentPanel}>
            <p className={s.payRow} data-fee><span>{payment.feeLabel}</span><strong>{payment.fee}</strong></p>
            {payment.rows.map((row, index) => (
              <p key={row.label} className={s.payRow}>
                {index === 0 ? <CreditCard size={17} aria-hidden="true" /> : null}
                <span>{row.label}</span>
                {row.value === true ? <span className={s.payYes}><GreenCheck size={20} label={CHAT_COPY.yes} /></span>
                  : row.logo ? <Image className={s.payLogo} src={row.logo} alt={row.value} height={18} />
                  : <b data-strong={index === 0 || undefined}>{row.value}</b>}
              </p>
            ))}
          </div>
          {payment.form ? (
            <>
              <button type="button" className={s.formToggle} aria-expanded={formOpen} onClick={() => setFormOpen(open => !open)}>
                <Eye size={18} aria-hidden="true" />{formOpen ? CHAT_COPY.hideForm : CHAT_COPY.previewForm}
              </button>
              {formOpen ? (
                <div className={s.formPreview} ref={formRef}>
                  <p className={s.fpTitle}>{payment.form.title}</p>
                  <p className={s.fpSub}>{payment.form.sub}</p>
                  {payment.form.fields.map(field => <p key={field} className={s.fpField}>{field} *<span aria-hidden="true" /></p>)}
                  <p className={s.fpTotal}><span>{payment.feeLabel}</span><b>{payment.fee}</b></p>
                  <span className={s.fpPay}><Lock size={17} aria-hidden="true" />{CHAT_COPY.payAndRegister(payment.fee)}</span>
                  <p className={s.fpFine}>{CHAT_COPY.secureVia} <Image src={payment.form.logo} alt="Stripe" height={13} /> · {CHAT_COPY.previewOnly}</p>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}

      <div className={s.cardFoot} data-applied={applied || undefined}>
          <p className={s.done} aria-live="polite" inert={!applied || undefined}>
            <GreenCheck size={22} />
            <span>{ASSISTANT_COPY.applied(count, noun(count), card.applied)}</span>
            <button type="button" className={s.undo} onClick={() => setApplied(false)}>{CHAT_COPY.undo}</button>
          </p>
          <div className={s.buttons} inert={applied || undefined}>
            <button type="button" className={s.ghost} onClick={() => setIncluded(card.rows.map(() => true))}>{cancel}</button>
            <button type="button" className={s.go} data-press={pressed || undefined} disabled={count === 0} onClick={() => setApplied(true)}>
              <Check size={17} aria-hidden="true" />
              <span>{card.apply} {count === total ? `${count} ${noun(count)}` : ASSISTANT_COPY.some(count, total, noun(total))}</span>
            </button>
          </div>
      </div>
    </div>
  );
}
