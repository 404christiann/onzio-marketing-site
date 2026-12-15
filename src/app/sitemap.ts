import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
import { sitemapEntries } from "@/i18n/locales";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(siteUrl);
}
