"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AuthenticatedTopbar from "@/components/AuthenticatedTopbar";
import AddressStep from "@/components/commerce/AddressStep";
import CheckoutAccount from "@/components/commerce/CheckoutAccount";
import OrderPanel from "@/components/commerce/OrderPanel";
import { Choice, Field, Notice } from "@/components/commerce/ui";
import { useAuth } from "@/contexts/AuthContext";
import {
  checkout, commerceFailure, getCommerceConfig, getCommerceOffer, getMyOrder, getParticipant, listMyOrders,
  offerCopy, previewTotals, quoteShipping,
  type CommerceConfig, type CommerceOffer, type CommerceOrder, type Participant, type PaymentMethod,
  type SavedAddress, type ShippingQuote, type Totals,
} from "@/lib/api/commerce";
import { commerceCopy, failureText, type CommerceCopy } from "@/lib/commerce/copy";
import { digits, isValidCpf, maskCpf, money } from "@/lib/commerce/format";
import { isPublicLocale, type PublicLocale } from "@/lib/locales";

type Step = "participant" | "delivery" | "review";

export default function CheckoutContent() {
  const query = useSearchParams();
  const slug = query.get("offer") ?? "";
  const localeParam = query.get("locale") ?? "pt-BR";
  const locale: PublicLocale = isPublicLocale(localeParam) ? localeParam : "pt-BR";
  const copy = commerceCopy[locale];
  const { token, status, logout } = useAuth();

  const [config, setConfig] = useState<CommerceConfig | null>(null);
  const [offer, setOffer] = useState<CommerceOffer | null>(null);
  const [missing, setMissing] = useState(!slug);
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [order, setOrder] = useState<CommerceOrder | null>(null);
  const [reload, setReload] = useState(0);
  const [settled, setSettled] = useState(false);
  if (!settled && status !== "loading") setSettled(true);

  useEffect(() => {
    let live = true;
    if (!slug) return;
    Promise.all([getCommerceConfig(), getCommerceOffer(slug)])
      .then(([settings, item]) => { if (live) { setConfig(settings); setOffer(item); } })
      .catch(() => { if (live) setMissing(true); });
    return () => { live = false; };
  }, [slug]);

  useEffect(() => {
    if (!token) return;
    let live = true;
    getParticipant(token).then((value) => { if (live) setParticipant(value); })
      .catch((error) => { if (live && commerceFailure(error).status === 401) logout(); });
    return () => { live = false; };
  }, [token, reload, logout]);

  const ready = Boolean(token && participant?.emailVerified && participant.hasPlayer);

  // An interrupted purchase of this offer is resumed, not started again.
  useEffect(() => {
    if (!ready || !token || !offer) return;
    let live = true;
    listMyOrders(token).then((orders) => {
      const open = orders.find((item) => item.offerId === offer.id && item.status === "Pending");
      if (live && open) setOrder(open);
    }).catch(() => { /* The server still refuses a duplicate. */ });
    return () => { live = false; };
  }, [ready, token, offer]);

  const title = offer ? offerCopy(offer, locale).name : copy.checkoutTitle;

  return <main className="min-h-screen bg-void text-text-primary">
    {token ? <AuthenticatedTopbar /> : <header className="fixed inset-x-0 top-0 z-50 border-b border-gold-dim/35 bg-void/94">
      <div className="mx-auto flex h-16 max-w-2xl items-center px-4 sm:px-6">
        <Link href={`/${locale}/`} className="font-display text-lg tracking-wider text-gold">
          Myth<span className="text-gold-bright">Stride</span>
        </Link>
      </div>
    </header>}
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-28 sm:px-6">
      <Link href={`/${locale}/events/`} className="text-sm text-gold-muted">{copy.backToEvents}</Link>
      <h1 className="mt-5 break-words font-display text-3xl text-gold-bright">{title}</h1>
      {offer && <p className="mt-2 text-sm text-text-secondary">
        {offerCopy(offer, locale).shortDescription} · {offer.modality} ·{" "}
        <span className="text-gold-bright">{money(offer.priceMinor, locale, offer.currency)}</span>
      </p>}
      <div className="mt-6 grid gap-5">
        {config?.testMode && <Notice>{copy.testMode}</Notice>}
        {missing ? <Notice tone="error">{copy.unavailable}</Notice>
          : !offer || !config || !settled ? <p role="status">{copy.loading}</p>
            : order && token ? <>
              <OrderPanel key={order.id} copy={copy} locale={locale} token={token} initial={order}
                methods={config.paymentMethods} />
              <Link href="/my-registrations/" className="text-center text-gold-bright underline">{copy.track}</Link>
            </>
              : !config.checkoutEnabled ? <Notice>{copy.salesPaused}</Notice>
                : offer.available <= 0 ? <Notice>{copy.soldOut}</Notice>
                  : !ready || !token ? <section className="app-panel rounded-2xl p-5 sm:p-7">
                    {token && !participant ? <p role="status">{copy.loading}</p>
                      : <CheckoutAccount copy={copy} locale={locale} participant={participant}
                        onChanged={() => setReload((value) => value + 1)} />}
                  </section>
                    : <Purchase key={offer.id} copy={copy} locale={locale} token={token} config={config}
                      offer={offer} participant={participant!} onOrder={setOrder} />}
      </div>
    </div>
  </main>;
}

function Purchase({ copy, locale, token, config, offer, participant, onOrder }: {
  copy: CommerceCopy;
  locale: PublicLocale;
  token: string;
  config: CommerceConfig;
  offer: CommerceOffer;
  participant: Participant;
  onOrder: (order: CommerceOrder) => void;
}) {
  const physical = offer.hasPhysicalItem;
  const needsData = physical || offer.priceMinor > 0 || offer.requiresTaxId;
  const steps = useMemo<Step[]>(() => [
    ...(needsData ? ["participant" as const] : []), ...(physical ? ["delivery" as const] : []), "review",
  ], [needsData, physical]);

  const [index, setIndex] = useState(0);
  const step = steps[index];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [taxId, setTaxId] = useState("");
  const [touched, setTouched] = useState(false);
  const [pickup, setPickup] = useState(false);
  const [address, setAddress] = useState<SavedAddress | null>(null);
  const [quotes, setQuotes] = useState<{ addressId: string; list: ShippingQuote[] | null; error?: string } | null>(null);
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [quoteRound, setQuoteRound] = useState(0);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState("");
  const [totals, setTotals] = useState<Totals | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [method, setMethod] = useState<PaymentMethod | undefined>(config.paymentMethods[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addressId = physical && !pickup ? address?.id : undefined;
  const current = quotes && quotes.addressId === addressId ? quotes : null;
  const quote = current?.list?.find((item) => item.id === quoteId) ?? null;
  const shippingQuoteId = pickup ? undefined : quote?.id;

  useEffect(() => {
    if (!addressId) return;
    let live = true;
    quoteShipping(token, offer.id, addressId).then((list) => {
      if (!live) return;
      setQuotes({ addressId, list });
      setQuoteId(list[0]?.id ?? null);
    }).catch((caught) => {
      if (!live) return;
      const { reason } = commerceFailure(caught);
      const text = reason === "RegionNotServed" ? copy.freightRegion
        : reason === "NoCoverage" || reason === "NotShippable" ? copy.freightNone : copy.freightUnavailable;
      setQuotes({ addressId, list: null, error: text });
      setQuoteId(null);
    });
    return () => { live = false; };
  }, [addressId, token, offer.id, quoteRound, copy]);

  const summaryReady = !physical || pickup || Boolean(shippingQuoteId);

  const loadTotals = useCallback(
    () => previewTotals(token, offer.id, shippingQuoteId, coupon || undefined),
    [token, offer.id, shippingQuoteId, coupon],
  );

  useEffect(() => {
    if (step !== "review" || !summaryReady) return;
    let live = true;
    loadTotals().then((value) => { if (live) setTotals(value); }).catch((caught) => {
      if (!live) return;
      const failure = commerceFailure(caught);
      setError(failureText(copy, failure.reason, failure.status));
      if (failure.reason === "CouponRejected") setCoupon("");
      if (failure.reason === "QuoteExpired") { setIndex(steps.indexOf("delivery")); setQuoteRound((v) => v + 1); }
    });
    return () => { live = false; };
  }, [step, summaryReady, loadTotals, copy, steps]);

  const paid = (totals?.totalMinor ?? offer.priceMinor) > 0;
  const nameError = touched && (name.trim().length < 3 || !name.trim().includes(" ")) ? copy.invalidName : undefined;
  const phoneError = touched && physical && ![10, 11, 12, 13].includes(digits(phone).length) ? copy.invalidPhone : undefined;
  const taxError = touched && offer.requiresTaxId && !isValidCpf(taxId) ? copy.invalidCpf : undefined;

  function continueFromParticipant(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (name.trim().length < 3 || !name.trim().includes(" ")) return;
    if (physical && ![10, 11, 12, 13].includes(digits(phone).length)) return;
    if (offer.requiresTaxId && !isValidCpf(taxId)) return;
    setError(null);
    setIndex(index + 1);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !accepted || !totals || (paid && !method)) return;
    setBusy(true); setError(null);
    // One key per attempt, kept only while its outcome is unknown, so a retry cannot buy twice.
    const storageKey = `mythstride.checkout.${offer.id}`;
    const key = window.sessionStorage.getItem(storageKey) ?? window.crypto.randomUUID();
    window.sessionStorage.setItem(storageKey, key);
    try {
      const created = await checkout(token, {
        offerId: offer.id, idempotencyKey: key,
        participantName: needsData ? name.trim() : undefined,
        phone: physical ? phone : undefined,
        taxId: offer.requiresTaxId ? digits(taxId) : undefined,
        addressId, shippingQuoteId, pickup,
        couponCode: coupon || undefined,
        acceptedTermsVersion: config.termsVersion,
        marketingConsent: marketing,
        paymentMethod: paid ? method : undefined,
      });
      window.sessionStorage.removeItem(storageKey);
      onOrder(created);
    } catch (caught) {
      const failure = commerceFailure(caught);
      if (failure.status !== 0) window.sessionStorage.removeItem(storageKey);
      setError(failureText(copy, failure.reason, failure.status));
      if (failure.reason === "PendingOrder" && failure.orderId) {
        await getMyOrder(token, failure.orderId).then(onOrder).catch(() => {});
      } else if (failure.reason === "QuoteExpired") {
        setIndex(steps.indexOf("delivery")); setQuoteRound((value) => value + 1);
      } else if (failure.field === "participantName" || failure.field === "phone" || failure.field === "taxId") {
        setTouched(true); setIndex(0);
      }
    } finally { setBusy(false); }
  }

  const format = (minor: number) => money(minor, locale, offer.currency);

  return <section className="app-panel rounded-2xl p-5 sm:p-7">
    <ol className="mb-6 flex gap-2 text-xs" aria-label={copy.checkoutTitle}>
      {steps.map((item, position) => <li key={item} aria-current={position === index ? "step" : undefined}
        className={`flex-1 border-t-2 pt-2 ${position <= index ? "border-gold-bright text-gold-bright" : "border-gold-dim/40 text-text-muted"}`}>
        {copy.steps[item]}
      </li>)}
    </ol>

    {step === "participant" && <form onSubmit={continueFromParticipant} className="grid gap-4" noValidate>
      <p className="break-all text-sm text-text-secondary">{participant.email}</p>
      <Field label={copy.fullName} autoComplete="name" maxLength={120} value={name} error={nameError}
        onChange={(e) => setName(e.target.value)} />
      {physical && <Field label={copy.phone} type="tel" inputMode="tel" autoComplete="tel" maxLength={20}
        value={phone} error={phoneError} onChange={(e) => setPhone(e.target.value)} />}
      {offer.requiresTaxId && <Field label={copy.cpf} inputMode="numeric" maxLength={14} value={taxId}
        error={taxError} hint={copy.cpfWhy} onChange={(e) => setTaxId(maskCpf(e.target.value))} />}
      <button className="button button--primary w-full">{copy.next}</button>
    </form>}

    {step === "delivery" && <div className="grid gap-5">
      {offer.pickupEnabled && <div className="grid gap-3">
        <Choice name="delivery" checked={!pickup} onSelect={() => setPickup(false)}>{copy.ship}</Choice>
        <Choice name="delivery" checked={pickup} onSelect={() => setPickup(true)}>
          <span className="block">{copy.pickup}</span>
          {offer.pickupInstructions && <span className="text-text-muted">{offer.pickupInstructions}</span>}
        </Choice>
      </div>}
      {!pickup && <AddressStep copy={copy} token={token} selected={address} onSelect={setAddress}
        defaultRecipient={name} />}
      {!pickup && address && <div className="grid gap-3">
        <h2 className="font-display text-lg text-gold-bright">{copy.freightTitle}</h2>
        {!current && <p role="status" className="text-sm text-text-secondary">{copy.freightLoading}</p>}
        {current?.error && <>
          <Notice tone="error">{current.error}</Notice>
          <button type="button" className="button button--secondary" onClick={() => {
            setQuotes(null); setQuoteRound((value) => value + 1);
          }}>{copy.retry}</button>
        </>}
        {current?.list?.map((item) => <Choice key={item.id} name="quote" checked={quoteId === item.id}
          onSelect={() => setQuoteId(item.id)}>
          <span className="flex flex-wrap justify-between gap-2">
            <span>{item.carrier} · {item.service} · {item.deliveryDays} {copy.businessDays}</span>
            <span className="text-gold-bright">{item.priceMinor === 0 ? copy.free : format(item.priceMinor)}</span>
          </span>
        </Choice>)}
      </div>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className="button button--primary w-full" disabled={!summaryReady}
          onClick={() => { setError(null); setTotals(null); setIndex(index + 1); }}>{copy.next}</button>
        {index > 0 && <button type="button" className="button button--secondary w-full"
          onClick={() => setIndex(index - 1)}>{copy.back}</button>}
      </div>
    </div>}

    {step === "review" && <form onSubmit={(event) => void submit(event)} className="grid gap-5">
      {offer.priceMinor > 0 && <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <Field label={`${copy.coupon} (${copy.optional})`} maxLength={40} value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())} />
        </div>
        <button type="button" className="button button--secondary" onClick={() => {
          setError(null); setTotals(null); setCoupon(couponInput.trim());
        }}>{copy.applyCoupon}</button>
      </div>}
      <div>
        <h2 className="font-display text-lg text-gold-bright">{copy.summary}</h2>
        {!totals ? <p role="status" className="mt-2 text-sm">{copy.loading}</p> : <dl className="mt-3 grid gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-text-muted">{copy.subtotal}</dt><dd>{format(totals.subtotalMinor)}</dd></div>
          {totals.discountMinor > 0 && <div className="flex justify-between"><dt className="text-text-muted">{copy.discount}</dt><dd className="text-emerald">−{format(totals.discountMinor)}</dd></div>}
          {physical && <div className="flex justify-between"><dt className="text-text-muted">{copy.shipping}</dt><dd>{totals.shippingMinor === 0 ? copy.free : format(totals.shippingMinor)}</dd></div>}
          <div className="flex justify-between border-t border-gold-dim/40 pt-3 font-display text-lg text-gold-bright"><dt>{copy.total}</dt><dd>{format(totals.totalMinor)}</dd></div>
        </dl>}
      </div>

      {paid && <fieldset className="grid gap-3">
        <legend className="mb-3 text-sm">{copy.payWith}</legend>
        {config.paymentMethods.map((item) => <Choice key={item} name="method" checked={method === item}
          onSelect={() => setMethod(item)}>
          <span className="block">{item === "pix" ? copy.pix : copy.card}</span>
          {item === "card" && <span className="text-xs text-text-muted">{copy.cardNote}</span>}
        </Choice>)}
        {config.paymentMethods.length === 0 && <Notice tone="error">{copy.errors.PaymentUnavailable}</Notice>}
      </fieldset>}

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)}
          className="mt-1 size-5 shrink-0 accent-[var(--color-emerald)]" />
        <span>{copy.terms} <a className="text-gold-bright underline" href={`/${locale}/terms/`} target="_blank" rel="noreferrer">{copy.termsLink}</a>{" "}
          {copy.and} <a className="text-gold-bright underline" href={`/${locale}/privacy/`} target="_blank" rel="noreferrer">{copy.privacyLink}</a>.</span>
      </label>
      <label className="flex items-start gap-3 text-sm text-text-secondary">
        <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)}
          className="mt-1 size-5 shrink-0 accent-[var(--color-emerald)]" />
        <span>{copy.marketing} ({copy.optional})</span>
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button className="button button--primary w-full"
          disabled={busy || !accepted || !totals || (paid && !method)}>
          {busy ? copy.processing : paid ? copy.confirmPaid : copy.confirmFree}
        </button>
        {index > 0 && <button type="button" className="button button--secondary w-full" disabled={busy}
          onClick={() => setIndex(index - 1)}>{copy.back}</button>}
      </div>
    </form>}
    {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
  </section>;
}
