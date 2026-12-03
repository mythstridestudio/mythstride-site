import { apiFetch } from "./client";

export interface EventAutoEnrollmentSettings {
  enabled: boolean;
  compatible: boolean;
  openNow: boolean;
  processed: number;
  participants: number;
}

export function getEventAutoEnrollment(accessToken: string, eventId: string) {
  return apiFetch<EventAutoEnrollmentSettings>(
    `/api/event-auto-enrollment/${encodeURIComponent(eventId)}`,
    { accessToken, cache: "no-store" },
  );
}

export async function configureEventAutoEnrollment(
  accessToken: string,
  eventId: string,
  enabled: boolean,
  confirmed: boolean,
) {
  if (enabled && !confirmed) {
    throw new Error("Confirme que o evento é gratuito, apenas virtual e sem aceite adicional.");
  }
  await apiFetch<void>(`/api/event-auto-enrollment/${encodeURIComponent(eventId)}`, {
    method: "PUT",
    accessToken,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ enabled, confirmFreeVirtualEvent: enabled && confirmed }),
  });
}
