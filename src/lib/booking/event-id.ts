// The browser takes the Schedule event_id from the embed's bookingSuccessfulV2 `data.uid` and the server from the
// webhook's `payload.uid`, so Meta dedupes the two without a round-trip. A booking that needs host approval reports
// PENDING first and only counts once it is ACCEPTED.
const UID_PATTERN = /^[A-Za-z0-9_-]{6,48}$/;

export function scheduleEventId(bookingUid: unknown): string | undefined {
  if (typeof bookingUid !== "string" || !UID_PATTERN.test(bookingUid)) return undefined;
  return `schedule_${bookingUid}`;
}

export function isConfirmedBookingStatus(status: unknown): boolean {
  return typeof status === "string" && status.trim().toLowerCase() === "accepted";
}

export function createClientDeduper(): { shouldFire(eventId: string): boolean } {
  const seen = new Set<string>();
  return {
    shouldFire(eventId: string): boolean {
      if (seen.has(eventId)) return false;
      seen.add(eventId);
      return true;
    },
  };
}
