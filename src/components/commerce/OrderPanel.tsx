"use client";

import { useCallback, useEffect, useState } from "react";
import {
  cancelOrder, commerceFailure, getMyOrder, payOrder,
  type CommerceOrder, type PaymentMethod,
} from "@/lib/api/commerce";
import { failureText, type CommerceCopy } from "@/lib/commerce/copy";
import { chargeMissing, dateTime, money, safeHttpsUrl } from "@/lib/commerce/format";
import { Notice } from "./ui";

const POLL_MS = 5000;
const POLL_LIMIT = 180;

/** One order: what to pay, what was confirmed and where the delivery is. */
export default function OrderPanel({ copy, locale, token, initial, methods }: {
  copy: CommerceCopy;
  locale: string;
  token: string;
  initial: CommerceOrder;
  methods: PaymentMethod[];
}) {
  const [order, setOrder] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const pending = order.status === "Pending";

  const refresh = useCallback(async () => {
    try { setOrder(await getMyOrder(token, initial.id)); }
    catch { /* The next poll or the button tries again. */ }
  }, [token, initial.id]);

  useEffect(() => {
    if (!pending) return;
    let polls = 0;
    const timer = window.setInterval(() => {
      if (++polls > POLL_LIMIT) window.clearInterval(timer);
      else if (document.visibilityState === "visible") void refresh();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [pending, refresh]);

  async function act(action: () => Promise<CommerceOrder>) {
    if (busy) return;
    setBusy(true); setError(null);
    try { setOrder(await action()); }
    catch (caught) {
      const failure = commerceFailure(caught);
      setError(failureText(copy, failure.reason, failure.status));
      await refresh();
    } finally { setBusy(false); }
  }

  const payment = order.payment;
  const checkoutUrl = safeHttpsUrl(payment?.checkoutUrl);
  const shipment = order.shipment;
  const format = (minor: number) => money(minor, locale, order.currency);

  return <article className="app-panel grid gap-5 rounded-2xl p-5 sm:p-7">
    <header>
      <p className="break-all text-xs text-text-muted">{copy.order} {order.id}</p>
      <h3 className="mt-2 font-display text-xl text-gold-bright" role="status">{copy.status[order.status]}</h3>
      <p className="mt-1 text-sm text-text-secondary">
        {order.product?.eventName} · {format(order.totalMinor)}
        {payment ? ` · ${copy.paymentStatus[payment.status as keyof typeof copy.paymentStatus] ?? payment.status}` : ""}
      </p>
      {order.closedReason && <p className="mt-1 text-sm text-text-muted">
        {copy.closed[order.closedReason as keyof typeof copy.closed] ?? order.closedReason}
      </p>}
    </header>

    {pending && payment && <section className="rpg-inset grid gap-4 rounded-xl p-4">
      <p className="text-sm text-text-secondary">{copy.payUntil} {dateTime(order.expiresAtUtc, locale)}</p>
      {payment.method === "pix" && payment.pixCopyPaste && <>
        <p className="text-sm">{copy.pixInstructions}</p>
        {payment.pixQrImageBase64 &&
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="QR Code Pix" width={220} height={220} className="mx-auto rounded-lg bg-white p-2"
            src={`data:image/png;base64,${payment.pixQrImageBase64}`} />}
        <p className="rounded-lg border border-gold-dim/45 p-3 font-mono text-xs break-all">{payment.pixCopyPaste}</p>
        <button type="button" className="button button--primary w-full" onClick={() => {
          void navigator.clipboard.writeText(payment.pixCopyPaste ?? "").then(() => setCopied(true));
        }}>{copy.copy}</button>
        {copied && <Notice tone="success">{copy.copied}</Notice>}
      </>}
      {!(payment.method === "pix" && payment.pixCopyPaste) && checkoutUrl && <>
        <p className="text-sm text-text-secondary">{payment.method === "pix" ? copy.pixHosted : copy.cardNote}</p>
        <a className="button button--primary w-full text-center" href={checkoutUrl}
          rel="noreferrer noopener">{copy.openCard}</a>
      </>}
      {chargeMissing(payment) && <>
        <Notice tone="error">{copy.chargeMissing}</Notice>
        <button type="button" className="button button--primary w-full" disabled={busy}
          onClick={() => void act(() => payOrder(token, order.id, payment.method))}>{copy.retryPayment}</button>
      </>}
      <p className="text-xs text-text-muted">{copy.awaiting}</p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className="button button--secondary w-full" disabled={busy}
          onClick={() => void refresh()}>{copy.refresh}</button>
        {methods.filter((method) => method !== payment.method).map((method) => <button key={method} type="button"
          className="button button--secondary w-full" disabled={busy}
          onClick={() => void act(() => payOrder(token, order.id, method))}>
          {method === "pix" ? copy.switchToPix : copy.switchToCard}
        </button>)}
      </div>
      <button type="button" className="min-h-11 text-sm text-text-muted underline" disabled={busy}
        onClick={() => { if (window.confirm(copy.cancelConfirm)) void act(() => cancelOrder(token, order.id)); }}>
        {copy.cancel}
      </button>
    </section>}

    <dl className="grid gap-2 border-t border-gold-dim/40 pt-4 text-sm">
      {([[copy.subtotal, order.priceMinor], [copy.discount, -order.discountMinor],
        [copy.shipping, order.shippingMinor]] as const).filter(([, value]) => value !== 0)
        .map(([label, value]) => <div key={label} className="flex justify-between gap-4">
          <dt className="text-text-muted">{label}</dt><dd>{format(value)}</dd>
        </div>)}
      <div className="flex justify-between gap-4 font-display text-gold-bright">
        <dt>{copy.total}</dt><dd>{format(order.totalMinor)}</dd>
      </div>
    </dl>

    {shipment && shipment.status !== "NotRequired" && order.status === "Confirmed" &&
      <section className="text-sm">
        <h4 className="font-display text-gold-bright">{copy.deliveryTitle}</h4>
        <p className="mt-1">{copy.delivery[shipment.status as keyof typeof copy.delivery] ?? shipment.status}
          {shipment.carrier ? ` · ${shipment.carrier}` : ""}</p>
        {shipment.trackingCode && <p className="break-all">{copy.tracking}: {shipment.trackingCode}</p>}
        {shipment.estimatedDeliveryUtc && <p>{copy.estimated}: {dateTime(shipment.estimatedDeliveryUtc, locale)}</p>}
      </section>}
    {order.enrollment && order.status === "Confirmed" && <Notice tone="success">{copy.appNote}</Notice>}
    {error && <Notice tone="error">{error}</Notice>}
  </article>;
}
