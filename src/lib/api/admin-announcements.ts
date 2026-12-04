import { apiFetch } from "./client";

/** A dashboard announcement as the API returns it (`ComunicadosController`). */
export interface AdminAnnouncement {
  id: string;
  titulo: string;
  mensagem: string;
  ativo: boolean;
  criadoEmUtc: string;
  publicadoEmUtc: string | null;
}

export const ANNOUNCEMENT_TITLE_MAX = 120;
export const ANNOUNCEMENT_MESSAGE_MAX = 4000;

export type AnnouncementState = "draft" | "live" | "withdrawn";

/** Draft: never published. Live: shown to players. Withdrawn: published, then turned off. */
export function announcementState(item: Pick<AdminAnnouncement, "ativo" | "publicadoEmUtc">): AnnouncementState {
  if (item.ativo) return "live";
  return item.publicadoEmUtc ? "withdrawn" : "draft";
}

export function listAdminAnnouncements(accessToken: string) {
  return apiFetch<AdminAnnouncement[]>("/api/comunicados/admin", { accessToken, cache: "no-store" });
}

export function createAdminAnnouncement(accessToken: string, request: { titulo: string; mensagem: string }) {
  return apiFetch<AdminAnnouncement>("/api/comunicados/admin", {
    method: "POST",
    accessToken,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ titulo: request.titulo.trim(), mensagem: request.mensagem.trim() }),
  });
}

export async function publishAdminAnnouncement(accessToken: string, id: string) {
  await apiFetch<unknown>(`/api/comunicados/admin/${encodeURIComponent(id)}/publicar`, { method: "POST", accessToken });
}

export async function withdrawAdminAnnouncement(accessToken: string, id: string) {
  await apiFetch<unknown>(`/api/comunicados/admin/${encodeURIComponent(id)}/desativar`, { method: "POST", accessToken });
}
