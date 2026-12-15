import type { ContactInterest } from "@/lib/contact";
import { contactFields } from "@/lib/contact-fields";
import { getContent } from "./shared/content";
import type { Locale } from "./i18n";
import { InquirySubmit } from "./inquiry";
import s from "./site.module.css";

export function ContactForm({ id, locale, interest }: { id?: string; locale: Locale; interest: ContactInterest }) {
  const { form } = getContent(locale).closing;
  return (
    <form id={id} className={s.form} aria-label={form.ariaLabel} noValidate>
      <div className={s.fieldGrid}>
        <label className={s.field} htmlFor="site-name">
          <span>{form.name.label}</span>
          <input id="site-name" name="name" type="text" autoComplete="name" maxLength={contactFields.name.maxLength} placeholder={form.name.placeholder} />
        </label>
        <label className={s.field} htmlFor="site-email">
          <span>{form.email.label}</span>
          <input id="site-email" name="email" type="email" autoComplete="email" maxLength={contactFields.email.maxLength} placeholder={form.email.placeholder} />
        </label>
        <label className={`${s.field} ${s.fieldWide}`} htmlFor="site-phone">
          <span>{form.phone.label}</span>
          <input id="site-phone" name="phone" type="tel" autoComplete="tel" maxLength={contactFields.phone.maxLength} placeholder={form.phone.placeholder} />
        </label>
      </div>

      <input type="hidden" name="interest" value={interest} />
      <label className="form-honeypot" aria-hidden="true">
        Company website
        <input type="text" name="companyWebsite" tabIndex={-1} autoComplete="off" />
      </label>
      <InquirySubmit label={form.submit} locale={locale} errors={form} />
      <p className={s.consent}>{form.consent}</p>
    </form>
  );
}
