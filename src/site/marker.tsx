import { markerLabels, type Marker } from "./shared/content";
import type { Locale } from "./i18n";
import s from "./site.module.css";

export function MarkerView({ marker, locale = "en" }: { marker: Marker; locale?: Locale }) {
  return (
    <span className={s.marker}>
      <span className={s.tag} data-kind={marker.kind}>{markerLabels[locale][marker.kind]}</span>
      {marker.note ? <span className={s.markerNote}>{marker.note}</span> : null}
    </span>
  );
}
