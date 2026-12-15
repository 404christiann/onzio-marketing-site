import { after } from "next/server";
import { Resend } from "resend";
import { handleContactRequest } from "@/lib/tracking/contact-handler";
import { sendCapi, sendPostHog } from "@/lib/tracking/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handleContactRequest(request, {
    env: process.env,
    scheduleAfter: (fn) => after(fn),
    sendEmail: (message) => new Resend(process.env.RESEND_API_KEY).emails.send(message),
    sendCapi,
    sendPostHog,
  });
}
