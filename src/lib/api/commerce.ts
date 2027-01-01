import { apiFetch } from "./client";

export interface CommerceOffer {
  id: string;
  eventoId: string;
  slug: string;
  sku: string;
  modality: "Running" | "Cycling";
  currency: string;
  priceMinor: number;
  hasPhysicalItem: boolean;
  hasDigitalBenefit: boolean;
  localizedContentJson: string;
  available: number;
}

export interface CommerceOrder {
  id: string;
  offerId: string;
  priceMinor: number;
  currency: string;
  status: "Pending" | "Confirmed" | "Cancelled" | "Refunded";
  createdAtUtc: string;
  confirmedAtUtc: string | null;
  expiresAtUtc: string | null;
}

export interface AdminCommerceOffer extends Omit<CommerceOffer, "available" | "localizedContentJson"> {
  stockTotal: number;
  stockReserved: number;
  stockSold: number;
  published: boolean;
  salesOpenUtc: string;
  salesCloseUtc: string | null;
}

export interface AdminCommerceOrder {
  id: string;
  usuarioId: string;
  jogadorId: string;
  offerId: string;
  email: string | null;
  playerName: string | null;
  priceMinor: number;
  currency: string;
  status: number;
  paymentStatus: number | null;
  createdAtUtc: string;
  confirmedAtUtc: string | null;
}

export function listCommerceOffers() {
  return apiFetch<CommerceOffer[]>("/api/commerce/offers", { cache: "no-store" });
}

export function getCommerceOffer(slug: string) {
  return apiFetch<CommerceOffer>(`/api/commerce/offers/${encodeURIComponent(slug)}`, { cache: "no-store" });
}

export function checkoutCommerceOffer(token: string, offerId: string, idempotencyKey: string) {
  return apiFetch<CommerceOrder>("/api/commerce/checkout", {
    method: "POST", accessToken: token,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ offerId, idempotencyKey }),
  });
}

export function listMyCommerceOrders(token: string) {
  return apiFetch<CommerceOrder[]>("/api/commerce/orders", { accessToken: token, cache: "no-store" });
}

export function listAdminCommerceOffers(token: string) {
  return apiFetch<AdminCommerceOffer[]>("/api/admin/commerce/offers", { accessToken: token, cache: "no-store" });
}

export function listAdminCommerceOrders(token: string, page = 1) {
  return apiFetch<AdminCommerceOrder[]>(
    `/api/admin/commerce/orders?page=${page}`, { accessToken: token, cache: "no-store" });
}

export interface CreateCommerceOfferRequest {
  eventoId: string;
  slug: string;
  sku: string;
  modality: "Running" | "Cycling";
  priceMinor: number;
  currency: "BRL";
  stockTotal: number;
  hasPhysicalItem: boolean;
  hasDigitalBenefit: boolean;
  salesOpenUtc: string;
  salesCloseUtc: string | null;
  localizedContentJson: string;
}

export function createCommerceOffer(token: string, request: CreateCommerceOfferRequest) {
  return apiFetch<{ id: string; slug: string; published: boolean }>("/api/admin/commerce/offers", {
    method: "POST", accessToken: token,
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(request),
  });
}

export function publishCommerceOffer(token: string, offerId: string) {
  return apiFetch<{ id: string; published: boolean }>(
    `/api/admin/commerce/offers/${encodeURIComponent(offerId)}/publish`,
    { method: "POST", accessToken: token });
}

export type LocalizedOffer = { name: string; shortDescription: string; description?: string };

export function offerCopy(offer: CommerceOffer, locale: "pt-BR" | "en" | "es"): LocalizedOffer {
  try {
    const content: unknown = JSON.parse(offer.localizedContentJson);
    if (content && typeof content === "object") {
      const translated = (content as Record<string, unknown>)[locale];
      if (translated && typeof translated === "object") {
        const fields = translated as Record<string, unknown>;
        if (typeof fields.name === "string" && typeof fields.shortDescription === "string") {
          return { name: fields.name, shortDescription: fields.shortDescription,
            description: typeof fields.description === "string" ? fields.description : undefined };
        }
      }
    }
  } catch { /* The API remains the authority; do not render invalid copy as HTML. */ }
  return { name: offer.slug, shortDescription: "" };
}
