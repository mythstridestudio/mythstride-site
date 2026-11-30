import { apiFetch, ApiError } from "./client";

export interface Certificate {
  state: "disabled" | "incomplete" | "name_required" | "pending" | "issued" | "revoked";
  code?: string;
  athleteName?: string;
  eventName?: string;
  requiredKm?: number;
  completedKm?: number;
  completedAtUtc?: string;
  issuedAtUtc?: string;
  validationUrl?: string;
  pdfSha256?: string;
  version?: number;
}

export const verifyCertificate = (code: string) =>
  apiFetch<Certificate>(`/api/certificates/verify/${encodeURIComponent(code)}`, { cache: "no-store" });

export function certificatePdfUrl(code: string, download = false) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, "");
  if (!base) throw new Error("API não configurada.");
  return `${base}/api/certificates/verify/${encodeURIComponent(code)}/pdf${download ? "?download=true" : ""}`;
}

export async function adminCertificatePdf(path: string, token: string): Promise<Blob> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, "");
  if (!base) throw new Error("API não configurada.");
  const response = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!response.ok) throw new ApiError("Não foi possível gerar a prévia.", response.status, null);
  return response.blob();
}

export function certificateImageUrl(code: string) {
  return certificatePdfUrl(code).replace(/\/pdf$/, "/image?download=true");
}
