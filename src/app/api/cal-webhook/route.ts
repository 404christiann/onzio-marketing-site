import { after } from "next/server";
import { handleCalWebhookRequest } from "@/lib/booking/handler";
import { sendCapi, sendPostHog } from "@/lib/booking/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handleCalWebhookRequest(request, {
    env: process.env,
    scheduleAfter: (fn) => after(fn),
    sendCapi,
    sendPostHog,
  });
}
