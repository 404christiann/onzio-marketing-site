"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { List, X } from "@phosphor-icons/react";
import { trackPostHogOnly } from "@/lib/tracking/browser";
import { languageSwitch } from "@/lib/tracking/posthog-only";
import { getContent, visuals, type SiteLink } from "./shared/content";
import { homeSection, pagePath, type PageName, type Locale } from "./i18n";
import { Pill } from "./pill";
import s from "./site.module.css";

/**
 * Below 900px the links move into a full-height menu. The toggle is a disclosure: focus moves to the first link on open
 * and back to the toggle on close, Tab wraps inside the bar and the menu, Escape closes, and the page behind doesn't
 * scroll.
 */
export function Nav({ locale = "en", page, contactHref = "#contact" }: {
  locale?: Locale;
  /** The page being rendered. The 404 has none. */
  page?: PageName;
  contactHref?: string;
}) {
  const { nav } = getContent(locale);
  const hrefOf = (link: SiteLink) => ("section" in link ? homeSection(locale, page, link.section) : link.href);
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) toggle.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>("a")?.focus();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(true);
        return;
      }
      if (event.key !== "Tab" || !bar.current) return;
      const stops = Array.from(bar.current.querySelectorAll<HTMLElement>("a[href], button")).filter(el => el.offsetParent !== null);
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    // Growing past the breakpoint with the menu open would leave the page locked.
    const wide = matchMedia("(min-width: 900px)");
    const onWide = () => { if (wide.matches) setOpen(false); };
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open, close]);

  return (
    <header className={s.nav} ref={bar}>
      <div className={s.navInner}>
        <a className={s.brand} href={nav.homeHref} aria-label={nav.homeLabel}>
          <Image className={s.brandImage} src={visuals.logo.src} width={144} height={144} alt="" priority />
        </a>

        <nav className={s.navLinks} aria-label={nav.primaryLabel}>
          {nav.links.map(link => (
            <a key={link.label} href={hrefOf(link)}>{link.label}</a>
          ))}
        </nav>

        <div className={s.navRight}>
          <Languages locale={locale} page={page} />
          <Pill href={contactHref} variant="pop" size="sm" className={s.navCta} bookCall>{nav.bookCall}</Pill>
          <button
            ref={toggle}
            type="button"
            className={s.toggle}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? nav.closeMenu : nav.openMenu}
            onClick={() => (open ? close(false) : setOpen(true))}
          >
            {open ? <X size={24} weight="regular" aria-hidden="true" /> : <List size={24} weight="regular" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="site-menu" ref={menu} className={s.menu} data-open={open || undefined}>
        <nav aria-label={nav.mobileLabel}>
          {nav.links.map(link => (
            <a key={link.label} href={hrefOf(link)} onClick={() => close(false)}>
              <span>{link.label}</span>
            </a>
          ))}
        </nav>
        <div className={s.menuFoot}>
          <Languages locale={locale} page={page} />
          <Pill href={contactHref} variant="pop" block bookCall onClick={() => close(false)}>{nav.bookCall}</Pill>
        </div>
      </div>
    </header>
  );
}

/**
 * The other language is a full page load, since each language has its own root layout and <html lang>. Each code is
 * named in its own language for screen readers.
 */
function Languages({ locale, page }: { locale: Locale; page: PageName | undefined }) {
  const { languages } = getContent(locale).nav;
  return (
    <div className={s.lang} role="group" aria-label={languages.label}>
      {(["en", "es"] as const).map(code =>
        code === locale ? (
          <span key={code} aria-current="true" lang={code}>
            <span aria-hidden="true">{code.toUpperCase()}</span>
            <span className={s.srOnly}>{languages[code]}</span>
          </span>
        ) : (
          <a key={code} className={s.langOff} href={pagePath(code, page)} lang={code} hrefLang={code} onClick={() => trackPostHogOnly(languageSwitch(locale, code))}>
            <span aria-hidden="true">{code.toUpperCase()}</span>
            <span className={s.srOnly}>{languages[code]}</span>
          </a>
        ),
      )}
    </div>
  );
}
