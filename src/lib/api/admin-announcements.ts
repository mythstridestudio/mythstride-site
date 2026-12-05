import { apiFetch } from "./client";

/** A dashboard announcement as the API returns it (`ComunicadosController`). */
export interface AdminAnnouncement {
  id: string;
  titulo: string;
  mensagem: string;
  /** Optional picture, as the API stored it ("/uploads/announcements/..."). */
  imagemUrl?: string | null;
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

export function createAdminAnnouncement(
  accessToken: string,
  request: { titulo: string; mensagem: string; imagemUrl?: string | null },
) {
  return apiFetch<AdminAnnouncement>("/api/comunicados/admin", {
    method: "POST",
    accessToken,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      titulo: request.titulo.trim(),
      mensagem: request.mensagem.trim(),
      // Optional: the API keeps only its own upload's path.
      imagemUrl: request.imagemUrl ? announcementImagePath(request.imagemUrl) : null,
    }),
  });
}

/** Absolute URL of an API-stored picture, for previews. */
export function announcementImageUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!base) throw new Error("NEXT_PUBLIC_API_BASE_URL não configurada.");
  return new URL(path, `${base.replace(/\/$/, "")}/`).toString();
}

/** "/uploads/announcements/..." from an absolute or relative picture URL. */
export function announcementImagePath(url: string): string {
  return url.startsWith("/") ? url : new URL(url).pathname;
}

/** Uploads the announcement's optional picture to the .NET API (validated and re-encoded there). */
export async function uploadAdminAnnouncementImage(accessToken: string, file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const result = await apiFetch<{ url: string }>("/api/comunicados/admin/imagem", {
    method: "POST",
    accessToken,
    body: formData,
  });
  if (!result.url.startsWith("/uploads/announcements/")) {
    throw new Error("O servidor retornou uma URL de imagem inválida.");
  }
  return announcementImageUrl(result.url);
}

export async function publishAdminAnnouncement(accessToken: string, id: string) {
  await apiFetch<unknown>(`/api/comunicados/admin/${encodeURIComponent(id)}/publicar`, { method: "POST", accessToken });
}

export async function withdrawAdminAnnouncement(accessToken: string, id: string) {
  await apiFetch<unknown>(`/api/comunicados/admin/${encodeURIComponent(id)}/desativar`, { method: "POST", accessToken });
}
