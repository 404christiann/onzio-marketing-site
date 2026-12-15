import type { Metadata, ResolvingMetadata } from "next";
import { HomePage } from "@/site/home-page";
import { buildHomeMetadata } from "@/i18n/metadata";

export async function generateMetadata(_props: unknown, parent: ResolvingMetadata): Promise<Metadata> {
  return buildHomeMetadata("es", await parent);
}

export default function Home() {
  return <HomePage locale="es" />;
}
