import { elevationHeader, keepElevation } from "../commerce/elevation";
import { apiFetch } from "./client";

export interface AdminOffer {
  id: string;
  eventoId: string;
  slug: string;
  sku: string;
  modality: "Running" | "Cycling";
  priceMinor: number;
  currency: string;
  stockTotal: number;
  stockReserved: number;
  stockSold: number;
  hasPhysicalItem: boolean;
  hasDigitalBenefit: boolean;
  published: boolean;
  salesOpenUtc: string;
  salesCloseUtc: string | null;
  requiresEnrollment: boolean;
  requiresTaxId: boolean;
  originPostalCode: string | null;
  packagingType: string | null;
  packageHeightCm: number | null;
  packageWidthCm: number | null;
  packageLengthCm: number | null;
  packagingWeightGrams: number;
  declaredValueMinor: number | null;
  shippingMode: "Calculated" | "Fixed" | "Free" | "Subsidized";
  fixedShippingMinor: number;
  shippingSubsidyMinor: number;
  freeShippingThresholdMinor: number | null;
  allowedStates: string | null;
  pickupEnabled: boolean;
  pickupInstructions: string | null;
  fulfillmentTrigger: "AfterPayment" | "AfterChallengeCompletion" | "ScheduledDate";
  shipAfterUtc: string | null;
  items: { sku: string; name: string; quantity: number; unitWeightGrams: number }[];
}

export type OfferLogistics = Pick<AdminOffer,
  "requiresEnrollment" | "requiresTaxId" | "originPostalCode" | "packagingType" | "packageHeightCm"
  | "packageWidthCm" | "packageLengthCm" | "packagingWeightGrams" | "declaredValueMinor" | "shippingMode"
  | "fixedShippingMinor" | "shippingSubsidyMinor" | "freeShippingThresholdMinor" | "allowedStates"
  | "pickupEnabled" | "pickupInstructions" | "fulfillmentTrigger" | "shipAfterUtc" | "items"
  | "priceMinor" | "stockTotal">;

export interface CreateOfferRequest {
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

export interface AdminOrderRow {
  id: string;
  sku: string | null;
  totalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  currency: string;
  status: string;
  closedReason: string | null;
  createdAtUtc: string;
  couponCode: string | null;
  pickup: boolean;
  participantName: string | null;
  email: string | null;
  phone: string | null;
  paymentStatus: string | null;
  paymentMethod: string | null;
  deliveryStatus: string | null;
  underReview: boolean;
}

export interface OrderFilters {
  status?: string;
  paymentStatus?: string;
  deliveryStatus?: string;
  search?: string;
}

export interface AdminOrderDetail {
  order: AdminOrderRow;
  refundedMinor: number;
  ledgerIntact: boolean;
  ledger: { sequence: number; type: string; amountMinor: number; detail: string | null; occurredAtUtc: string }[];
  payments: { providerPaymentId: string; status: string; amountMinor: number; refundedMinor: number;
    feeMinor: number; method: string | null; installments: number; cardBrand: string | null;
    cardLast4: string | null; updatedAtUtc: string }[];
  shipment: { status: string; carrier: string | null; service: string | null; trackingCode: string | null;
    history: { status: string; note: string | null; occurredAtUtc: string }[] } | null;
}

export interface PersonalData {
  participantName: string | null;
  participantEmail: string | null;
  participantPhone: string | null;
  taxId: string | null;
  taxIdLast2: string | null;
  address: Record<string, string | null> | null;
}

export interface Summary {
  revenueMinor: number;
  productMinor: number;
  discountMinor: number;
  shippingChargedMinor: number;
  shippingCostMinor: number;
  feeMinor: number;
  partialRefundMinor: number;
  estimatedNetMinor: number;
  orders: Record<string, number>;
  payments: Record<string, { count: number; amountMinor: number }>;
  deliveries: Record<string, number>;
  stock: { id: string; sku: string; stockTotal: number; stockReserved: number; stockSold: number; available: number }[];
  openReviews: number;
  deadLetters: number;
}

export interface CommerceStatus {
  switches: { checkout: boolean; paymentCreation: boolean; enrollmentRelease: boolean; refunds: boolean; stopped: boolean };
  financeOperator: boolean;
  backOffice: boolean;
  mfaEnrolled: boolean;
}

export interface Review {
  id: string;
  orderId: string | null;
  providerPaymentId: string | null;
  reason: string;
  createdAtUtc: string;
  resolvedAtUtc: string | null;
  resolution: string | null;
}

export interface FulfillmentRow {
  orderId: string;
  participantName: string | null;
  pickup: boolean;
  status: string;
  carrier: string | null;
  trackingCode: string | null;
  confirmedAtUtc: string | null;
  blocker: string | null;
}

export interface Coupon {
  id: string;
  code: string;
  kind: "Percent" | "Fixed" | "FreeShipping";
  value: number;
  startsAtUtc: string;
  endsAtUtc: string | null;
  maxRedemptions: number | null;
  redeemed: number;
  maxPerPlayer: number;
  minSubtotalMinor: number;
  active: boolean;
}

export type CreateCouponRequest = Omit<Coupon, "id" | "redeemed" | "active"> & { offerId: string | null };

/** Same order as the server's delivery status values. */
export const DELIVERY_STATUSES = [
  "NotRequired", "Pending", "Preparing", "ReadyToShip", "Shipped", "Delivered", "Returned",
] as const;

const BASE = "/api/admin/commerce";

function call<T>(token: string, path: string, method = "GET", body?: unknown, otp?: string) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (otp) headers["X-Finance-Otp"] = otp;
  const elevation = elevationHeader();
  if (elevation) headers["X-Commerce-Elevation"] = elevation;
  return apiFetch<T>(`${BASE}${path}`, {
    method, accessToken: token, cache: "no-store", headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const query = (values: object) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) params.set(key, String(value));
  return params.size ? `?${params}` : "";
};

export const adminCommerce = {
  status: (t: string) => call<CommerceStatus>(t, "/status"),
  summary: (t: string) => call<Summary>(t, "/summary"),
  offers: (t: string) => call<AdminOffer[]>(t, "/offers"),
  createOffer: (t: string, r: CreateOfferRequest) => call<{ id: string; slug: string }>(t, "/offers", "POST", r),
  updateOffer: (t: string, id: string, r: OfferLogistics) => call<unknown>(t, `/offers/${id}`, "PUT", r),
  setPublished: (t: string, id: string, published: boolean) =>
    call<unknown>(t, `/offers/${id}/${published ? "publish" : "unpublish"}`, "POST"),
  coupons: (t: string) => call<Coupon[]>(t, "/coupons"),
  createCoupon: (t: string, r: CreateCouponRequest) => call<unknown>(t, "/coupons", "POST", r),
  deactivateCoupon: (t: string, id: string) => call<unknown>(t, `/coupons/${id}/deactivate`, "POST"),
  orders: (t: string, filters: OrderFilters, page: number) =>
    call<{ page: number; pageSize: number; total: number; items: AdminOrderRow[] }>(
      t, `/orders${query({ ...filters, page, pageSize: 25 })}`),
  order: (t: string, id: string) => call<AdminOrderDetail>(t, `/orders/${id}`),
  personalData: (t: string, id: string) => call<PersonalData>(t, `/orders/${id}/personal-data`),
  exportCsv: (t: string, kind: "finance" | "shipping", filters: OrderFilters) =>
    call<string>(t, `/orders/export${query({ ...filters, search: undefined, kind })}`),
  fulfillment: (t: string) => call<FulfillmentRow[]>(t, "/fulfillment"),
  updateShipment: (t: string, id: string, status: (typeof DELIVERY_STATUSES)[number],
    extra: { carrier?: string; trackingCode?: string; note?: string }) =>
    call<unknown>(t, `/orders/${id}/shipment`, "POST",
      { status: DELIVERY_STATUSES.indexOf(status), ...extra }),
  reviews: (t: string, resolved: boolean) => call<Review[]>(t, `/reviews?resolved=${resolved}`),
  resolveReview: (t: string, id: string, resolution: string, otp: string) =>
    call<unknown>(t, `/reviews/${id}/resolve`, "POST", { resolution }, otp),
  refund: (t: string, id: string, amountMinor: number | null, expectedRefundedMinor: number, otp: string) =>
    call<unknown>(t, `/orders/${id}/refund`, "POST", { amountMinor, expectedRefundedMinor }, otp),
  reconcile: (t: string, id: string) => call<unknown>(t, `/orders/${id}/reconcile`, "POST"),
  stop: (t: string) => call<unknown>(t, "/emergency-stop", "POST"),
  resume: (t: string, otp: string) => call<unknown>(t, "/emergency-stop", "DELETE", undefined, otp),
  enrollMfa: (t: string, enrollmentCode: string) =>
    call<{ secret: string; otpAuthUri: string }>(t, "/mfa/enroll", "POST", { enrollmentCode }),
  confirmMfa: (t: string, code: string) => call<unknown>(t, "/mfa/confirm", "POST", { code }),
  elevate: async (t: string, otp: string) => {
    const result = await call<{ token: string; expiresAtUtc: string }>(t, "/mfa/elevate", "POST", undefined, otp);
    keepElevation(result.token, result.expiresAtUtc);
  },
};
