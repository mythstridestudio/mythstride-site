import { apiFetch } from "./client";

export type Modality = "Running" | "Cycling";
export type PaymentMethod = "pix" | "card";

export interface CommerceConfig {
  termsVersion: string;
  currency: string;
  checkoutEnabled: boolean;
  paymentMethods: PaymentMethod[];
  testMode: boolean;
}

export interface CommerceOffer {
  id: string;
  eventoId: string;
  eventName: string;
  slug: string;
  sku: string;
  modality: Modality;
  currency: string;
  priceMinor: number;
  hasPhysicalItem: boolean;
  hasDigitalBenefit: boolean;
  salesOpenUtc: string;
  salesCloseUtc: string | null;
  localizedContentJson: string;
  requiresTaxId: boolean;
  pickupEnabled: boolean;
  pickupInstructions: string | null;
  shippingMode: string;
  freeShippingThresholdMinor: number | null;
  allowedStates: string | null;
  available: number;
}

export interface Participant {
  email: string;
  emailVerified: boolean;
  hasPlayer: boolean;
}

export interface PostalAddress {
  postalCode: string;
  street: string;
  district: string;
  city: string;
  state: string;
}

export interface AddressInput {
  recipientName: string;
  postalCode: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
  isDefault: boolean;
}

export interface SavedAddress extends AddressInput {
  id: string;
  country: string;
}

export interface ShippingQuote {
  id: string;
  carrier: string;
  service: string;
  priceMinor: number;
  currency: string;
  deliveryDays: number;
  expiresAtUtc: string;
}

export interface Totals {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
}

export interface CheckoutRequest {
  offerId: string;
  idempotencyKey: string;
  participantName?: string;
  phone?: string;
  taxId?: string;
  addressId?: string;
  shippingQuoteId?: string;
  pickup: boolean;
  couponCode?: string;
  acceptedTermsVersion: string;
  marketingConsent: boolean;
  paymentMethod?: PaymentMethod;
}

export type OrderStatus = "Pending" | "Confirmed" | "Cancelled" | "Refunded";

export interface CommerceOrder {
  id: string;
  offerId: string;
  priceMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
  currency: string;
  status: OrderStatus;
  closedReason: string | null;
  createdAtUtc: string;
  confirmedAtUtc: string | null;
  expiresAtUtc: string | null;
  pickup: boolean;
  couponCode: string | null;
  product: { eventName: string; sku: string; slug: string; modality: Modality } | null;
  payment: {
    method: PaymentMethod;
    status: string;
    amountMinor: number;
    currency: string;
    refundedMinor: number;
    expiresAtUtc: string | null;
    checkoutUrl: string | null;
    pixCopyPaste: string | null;
    pixQrImageBase64: string | null;
  } | null;
  enrollment: { eventoId: string; status: string } | null;
  shipment: {
    status: string;
    carrier: string | null;
    service: string | null;
    trackingCode: string | null;
    shippedAtUtc: string | null;
    estimatedDeliveryUtc: string | null;
    deliveredAtUtc: string | null;
  } | null;
}

const json = (token: string, method: string, body?: unknown): Parameters<typeof apiFetch>[1] => ({
  method,
  accessToken: token,
  cache: "no-store",
  headers: body === undefined ? undefined : { "Content-Type": "application/json" },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export { readCommerceFailure as commerceFailure } from "../commerce/failure";

export const getCommerceConfig = () => apiFetch<CommerceConfig>("/api/commerce/config", { cache: "no-store" });
export const listCommerceOffers = () => apiFetch<CommerceOffer[]>("/api/commerce/offers", { cache: "no-store" });
export const getCommerceOffer = (slug: string) =>
  apiFetch<CommerceOffer>(`/api/commerce/offers/${encodeURIComponent(slug)}`, { cache: "no-store" });

export const getParticipant = (token: string) =>
  apiFetch<Participant>("/api/commerce/participant", json(token, "GET"));
export const lookupPostalCode = (token: string, cep: string, signal?: AbortSignal) =>
  apiFetch<PostalAddress>(`/api/commerce/postal-codes/${cep}`, { ...json(token, "GET"), signal });

export const listAddresses = (token: string) =>
  apiFetch<SavedAddress[]>("/api/commerce/addresses", json(token, "GET"));
export const saveAddress = (token: string, input: AddressInput, id?: string) =>
  apiFetch<SavedAddress>(id ? `/api/commerce/addresses/${id}` : "/api/commerce/addresses",
    json(token, id ? "PUT" : "POST", input));
export const deleteAddress = (token: string, id: string) =>
  apiFetch<void>(`/api/commerce/addresses/${id}`, json(token, "DELETE"));

export const quoteShipping = (token: string, offerId: string, addressId: string) =>
  apiFetch<ShippingQuote[]>("/api/commerce/shipping-quotes", json(token, "POST", { offerId, addressId }));
export const previewTotals = (token: string, offerId: string, shippingQuoteId?: string, couponCode?: string) =>
  apiFetch<Totals>("/api/commerce/preview", json(token, "POST", { offerId, shippingQuoteId, couponCode }));
export const checkout = (token: string, request: CheckoutRequest) =>
  apiFetch<CommerceOrder>("/api/commerce/checkout", json(token, "POST", request));

export const listMyOrders = (token: string) =>
  apiFetch<CommerceOrder[]>("/api/commerce/orders", json(token, "GET"));
export const getMyOrder = (token: string, id: string) =>
  apiFetch<CommerceOrder>(`/api/commerce/orders/${id}`, json(token, "GET"));
export const payOrder = (token: string, id: string, method: PaymentMethod) =>
  apiFetch<CommerceOrder>(`/api/commerce/orders/${id}/payment`, json(token, "POST", { method }));
export const cancelOrder = (token: string, id: string) =>
  apiFetch<CommerceOrder>(`/api/commerce/orders/${id}/cancel`, json(token, "POST"));

export type LocalizedOffer = { name: string; shortDescription: string; description?: string };

export function offerCopy(offer: Pick<CommerceOffer, "localizedContentJson" | "slug">,
  locale: "pt-BR" | "en" | "es"): LocalizedOffer {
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
