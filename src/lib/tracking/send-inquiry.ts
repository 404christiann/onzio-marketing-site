import type { Dictionary, Locale } from "@/i18n";
import { leadProps } from "./audience.ts";
import { currentPageContext, getPostHogDistinctId, getStoredAttribution, track } from "./browser.ts";
import { createEventId } from "./event-id.ts";
import { shouldFireBrowserLead } from "./plan.ts";

type InquiryResult = { ok: true } | { ok: false; status: number; message?: string };

export async function sendInquiry(form: HTMLFormElement, lang: Locale): Promise<InquiryResult> {
  const formData = new FormData(form);
  const eventId = createEventId();
  const posthogId = getPostHogDistinctId();
  const pageType = currentPageContext().page_type;

  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        interest: formData.get("interest"),
        companyWebsite: formData.get("companyWebsite"),
        eventId,
        attribution: getStoredAttribution(),
        lang,
        ...(pageType === undefined ? {} : { pageType }),
        ...(posthogId === undefined ? {} : { posthogId }),
      }),
    });
    const result = await response.json() as { ok?: boolean; sent?: boolean; message?: string };
    if (!response.ok || !result.ok) return { ok: false, status: response.status, message: result.message };

    if (shouldFireBrowserLead(result)) {
      track("Lead", { ...leadProps({ interest: formData.get("interest"), pageType, lang }) }, { eventId });
    }
    return { ok: true };
  } catch {
    return { ok: false, status: 0 };
  }
}

export function inquiryErrorMessage(result: Extract<InquiryResult, { ok: false }>, lang: Locale, dict: Pick<Dictionary["contact"]["form"], "errorValidation" | "errorGeneric">) {
  if (lang !== "en") return result.status === 400 ? dict.errorValidation : dict.errorGeneric;
  return result.message ?? dict.errorGeneric;
}
