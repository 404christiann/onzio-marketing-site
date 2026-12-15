import type { Metadata, ResolvedMetadata, Viewport } from "next";
import { siteUrl } from "../lib/site-url.ts";
import { alternateLanguages, localeUrl, type Locale } from "./locales.ts";
import { getDictionary } from "./index.ts";

export const viewport: Viewport = { themeColor: "#ffffff" };

type Inherited = Pick<ResolvedMetadata, "openGraph" | "twitter">;
type ImageUrl = string | URL;

const ogLocale: Record<Locale, string> = { en: "en_US", es: "es_US" };

/*
 * There is no app/layout.tsx, so Next attaches the file-based images in src/app (opengraph-image.png,
 * twitter-image.png) to the root segment, above the locale layouts. Next replaces openGraph and twitter wholesale when
 * a later segment defines them, so the layouts and homepages pass the inherited images back in. Next resolved them
 * before metadataBase existed, so they are re-resolved the way Next resolves file-based images: localhost in dev, the
 * deployment URL on Vercel previews, metadataBase otherwise.
 */
function keepsResolvedHost(): boolean {
  if (process.env.NODE_ENV === "development") return true;
  return process.env.VERCEL_ENV === "preview" && Boolean(process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL);
}

function rebase(url: ImageUrl): ImageUrl {
  if (keepsResolvedHost()) return url;
  const parsed = new URL(url, "http://localhost");
  return `${parsed.pathname}${parsed.search}`;
}

function inheritImages<T extends { url: ImageUrl }>(images: ReadonlyArray<ImageUrl | T> | undefined): Array<ImageUrl | T> | undefined {
  if (!images?.length) return undefined;
  return images.map((image) => (typeof image === "string" || image instanceof URL ? rebase(image) : { ...image, url: rebase(image.url) }));
}

type PageCopy = { title?: string; description?: string };

function pageCopy(locale: Locale, overrides: PageCopy = {}): { title: string; description: string } {
  const { title, description } = getDictionary(locale).meta;
  return { title: overrides.title ?? title, description: overrides.description ?? description };
}

function sharedOpenGraph(locale: Locale, inherited?: Inherited, overrides?: PageCopy) {
  const { title, description } = pageCopy(locale, overrides);
  const images = inheritImages(inherited?.openGraph?.images);
  return {
    title,
    description,
    type: "website" as const,
    siteName: "Onzio",
    ...(images ? { images } : {}),
  };
}

export function buildLayoutMetadata(locale: Locale, inherited?: Inherited): Metadata {
  const { title, description } = getDictionary(locale).meta;
  const twitterImages = inheritImages(inherited?.twitter?.images);

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    openGraph: sharedOpenGraph(locale, inherited),
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(twitterImages ? { images: twitterImages } : {}),
    },
  };
}

/**
 * Next merges metadata shallowly, so this openGraph replaces the layout's whole object and has to rebuild its fields.
 * A page with its own title or description also gets a matching twitter object, or the layout's card would keep the
 * homepage copy.
 */
export function buildPageMetadata(locale: Locale, path: string, inherited?: Inherited, copy: PageCopy = {}): Metadata {
  const other: Locale = locale === "en" ? "es" : "en";
  const url = localeUrl(siteUrl, locale, path);
  const hasOwnCopy = copy.title !== undefined || copy.description !== undefined;
  const { title, description } = pageCopy(locale, copy);
  const twitterImages = inheritImages(inherited?.twitter?.images);
  return {
    ...(hasOwnCopy
      ? {
          title,
          description,
          twitter: {
            card: "summary_large_image" as const,
            title,
            description,
            ...(twitterImages ? { images: twitterImages } : {}),
          },
        }
      : {}),
    alternates: {
      canonical: url,
      languages: alternateLanguages(siteUrl, path),
    },
    openGraph: {
      ...sharedOpenGraph(locale, inherited, copy),
      url,
      locale: ogLocale[locale],
      alternateLocale: [ogLocale[other]],
    },
  };
}

export function buildHomeMetadata(locale: Locale, inherited?: Inherited): Metadata {
  return buildPageMetadata(locale, "/", inherited);
}
