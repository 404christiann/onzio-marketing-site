import Image from "next/image";
import Link from "next/link";
import type { ContactInterest } from "@/lib/contact";
import { getContent, visuals } from "./shared/content";
import { homeSection, type Locale, type PageName } from "./i18n";
import { ContactForm } from "./contact-form";
import { ContactMascots } from "./contact-mascots";
import { InstagramIcon } from "./instagram-icon";
import c from "./contact.module.css";
import s from "./site.module.css";

const CONTACT_FORM_ID = "site-contact-form";
const css = (vars: Record<string, string | number>) => vars as React.CSSProperties;

export function Closing({ locale, interest }: { locale: Locale; interest: ContactInterest }) {
  const { closing } = getContent(locale);
  return (
    <section className={`${s.section} ${c.contact}`} id="contact" aria-labelledby="site-closing">
      <div className={c.panel}>
        <div className={c.inner}>
          <div className={c.intro}>
            <h2 className={s.h2} id="site-closing" data-reveal>{closing.headline}</h2>
            <p className={`${s.lede} ${c.body}`} data-reveal style={css({ "--i": 1 })}>{closing.body}</p>
            <ContactMascots formId={CONTACT_FORM_ID} />
          </div>
          <div className={`${s.formCard} ${c.card}`} data-reveal style={css({ "--i": 2 })}>
            <ContactForm id={CONTACT_FORM_ID} locale={locale} interest={interest} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Socials({ newTab }: { newTab: string }) {
  return (
    <ul className={s.socials}>
      <li>
        <a href="https://www.instagram.com/onziofutbol/" className={s.social} aria-label={`Instagram ${newTab}`} target="_blank" rel="noopener noreferrer"><InstagramIcon /></a>
      </li>
    </ul>
  );
}

/** `contactHref` is where the Contact link goes. That is the page's own form, or the home page's form on a page without one. */
export function Footer({ locale, page, contactHref = "#contact" }: { locale: Locale; page?: PageName; contactHref?: string }) {
  const content = getContent(locale);
  const { footer } = content;
  const newTab = footer.opensInNewTab;
  return (
    <footer className={s.footer}>
      <div className={s.wrap}>
        <div className={s.footerTop}>
          <div>
            <a className={s.brand} href={content.nav.homeHref} aria-label={content.nav.homeLabel}>
              <Image className={s.brandImage} src={visuals.logo.src} width={144} height={144} alt="" />
            </a>
            <p className={s.tagline}>{footer.tagline}</p>
          </div>
          <div className={s.footerNav}>
          <ul className={s.footerLinks}>
            {footer.links.map(link => {
              const href = "href" in link ? link.href : link.section === "contact" ? contactHref : homeSection(locale, page, link.section);
              const external = href.startsWith("http");
              return (
                <li key={link.label}>
                  {external ? (
                    <a href={href} target="_blank" rel="noopener noreferrer">{link.label}<span className={s.srOnly}> {newTab}</span></a>
                  ) : href.startsWith("/") ? (
                    <Link href={href}>{link.label}</Link>
                  ) : (
                    <a href={href}>{link.label}</a>
                  )}
                </li>
              );
            })}
          </ul>
          <Socials newTab={newTab} />
          </div>
        </div>
        <p className={s.copyright}>{footer.copyright}</p>
      </div>
    </footer>
  );
}
