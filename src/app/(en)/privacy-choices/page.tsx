import type { Metadata, ResolvingMetadata } from "next";
import { PrivacyChoices as PrivacyChoicesPage } from "@/site/privacy-choices";
import { getDictionary } from "@/i18n";
import { buildPageMetadata } from "@/i18n/metadata";

export async function generateMetadata(_props: unknown, parent: ResolvingMetadata): Promise<Metadata> {
  const { metaTitle, metaDescription } = getDictionary("en").privacyChoices;
  return buildPageMetadata("en", "/privacy-choices", await parent, { title: metaTitle, description: metaDescription });
}

export default function PrivacyChoices() {
  return <PrivacyChoicesPage locale="en" />;
}
