import type { Metadata } from "next";
import { NotFound as NotFoundPage } from "@/site/not-found-page";
import { getDictionary } from "@/i18n";

export const metadata: Metadata = { title: getDictionary("es").notFound.title, robots: { index: false } };

export default function NotFound() {
  return <NotFoundPage locale="es" />;
}
