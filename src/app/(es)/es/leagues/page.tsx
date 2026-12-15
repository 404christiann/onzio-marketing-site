import type { Metadata, ResolvingMetadata } from "next";
import { AudiencePage } from "@/site/audience-page";
import { getDictionary } from "@/i18n";
import { buildPageMetadata } from "@/i18n/metadata";

export async function generateMetadata(_props: unknown, parent: ResolvingMetadata): Promise<Metadata> {
  const { title, description } = getDictionary("es").leagues.meta;
  return buildPageMetadata("es", "/leagues", await parent, { title, description });
}

export default function Leagues() {
  return <AudiencePage group="leagues" locale="es" />;
}
