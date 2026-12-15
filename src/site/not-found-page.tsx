import { getDictionary } from "@/i18n";
import { pagePath, type Locale } from "./i18n";
import { PlainPage } from "./plain-page";

export function NotFound({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale).notFound;
  return (
    <PlainPage locale={locale}>
      <h1>{dict.title}</h1>
      <p>{dict.text}</p>
      <p><a href={pagePath(locale)}>{dict.backHome}</a></p>
    </PlainPage>
  );
}
