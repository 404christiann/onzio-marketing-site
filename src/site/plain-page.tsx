import type { ReactNode } from "react";
import { pageTypeAttributes } from "@/lib/tracking/page-context";
import { RevealScope } from "./shared/use-reveal";
import { pagePath, type PageName, type Locale } from "./i18n";
import { LocaleProvider } from "./locale-context";
import { Nav } from "./nav";
import { Footer } from "./site-foot";
import p from "./plain-page.module.css";
import s from "./site.module.css";

export function PlainPage({ locale, page, children }: { locale: Locale; page?: PageName; children: ReactNode }) {
  const contactHref = pagePath(locale, "home", "contact");
  return (
    <LocaleProvider locale={locale}>
      <RevealScope className={s.page}>
        <Nav locale={locale} page={page} contactHref={contactHref} />
        <main id="top" {...(page === "privacy-choices" ? pageTypeAttributes("/privacy-choices") : {})}>
          <div className={`${s.wrap} ${p.column}`}>{children}</div>
        </main>
        <Footer locale={locale} page={page} contactHref={contactHref} />
      </RevealScope>
    </LocaleProvider>
  );
}
