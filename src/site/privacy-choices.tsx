import { getDictionary } from "@/i18n";
import { pagePath, type Locale } from "./i18n";
import { PlainPage } from "./plain-page";
import { PrivacyChoicesToggle } from "./privacy-choices-toggle";

export function PrivacyChoices({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale).privacyChoices;
  return (
    <PlainPage locale={locale} page="privacy-choices">
      <h1>{dict.title}</h1>
      <p>{dict.intro}</p>
      <p>{dict.optOut}</p>
      <p>{dict.gpc}</p>
      <PrivacyChoicesToggle dict={dict.toggle} />
      <p><a href={pagePath(locale)}>{dict.backHome}</a></p>
    </PlainPage>
  );
}
