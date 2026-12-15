import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";

// Unmatched URLs land here and call notFound(), so they get this group's not-found.tsx with a 404. This segment sets the title.
export const metadata: Metadata = { title: getDictionary("en").notFound.title, robots: { index: false } };

export default function CatchAll(): never {
  notFound();
}
