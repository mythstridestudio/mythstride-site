"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AuthenticatedTopbar from "@/components/AuthenticatedTopbar";
import { useAuth } from "@/contexts/AuthContext";
import { checkoutCommerceOffer, getCommerceOffer, offerCopy,
  type CommerceOffer, type CommerceOrder } from "@/lib/api/commerce";
import { ApiError } from "@/lib/api/client";
import { isPublicLocale, type PublicLocale } from "@/lib/locales";

export default function CheckoutContent() {
  const query = useSearchParams();
  const slug = query.get("offer") ?? "";
  const localeParam = query.get("locale") ?? "pt-BR";
  const locale: PublicLocale = isPublicLocale(localeParam) ? localeParam : "pt-BR";
  const { token, status } = useAuth();
  const [offer, setOffer] = useState<CommerceOffer | null>(null);
  const [order, setOrder] = useState<CommerceOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let live = true;
    if (!slug) return;
    getCommerceOffer(slug).then((item) => { if (live) setOffer(item); })
      .catch(() => { if (live) setError("Evento não disponível."); });
    return () => { live = false; };
  }, [slug]);

  async function confirm() {
    if (!offer || !token || pending) return;
    setPending(true);
    setError(null);
    try {
      const storageKey = `mythstride.checkout.${offer.id}`;
      let key = window.sessionStorage.getItem(storageKey);
      if (!key) {
        key = window.crypto.randomUUID();
        window.sessionStorage.setItem(storageKey, key);
      }
      setOrder(await checkoutCommerceOffer(token, offer.id, key));
    } catch (caught) {
      setError(caught instanceof ApiError && caught.status === 409
        ? "Inscrição indisponível ou já realizada. Consulte seus pedidos."
        : "Não foi possível concluir a inscrição. Tente novamente.");
    } finally { setPending(false); }
  }

  const title = offer ? offerCopy(offer, locale).name : "Checkout MythStride";
  const canCheckout = offer && !offer.hasPhysicalItem && offer.available > 0 &&
    (process.env.NEXT_PUBLIC_COMMERCE_TEST_MODE === "true" ||
      (offer.priceMinor === 0 && process.env.NEXT_PUBLIC_COMMERCE_LIVE === "true"));

  return <main className="min-h-screen bg-void text-text-primary">
    <AuthenticatedTopbar />
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-28 sm:px-6">
      <Link href={`/${locale}/events/`} className="text-sm text-gold-muted">← Eventos</Link>
      <h1 className="mt-6 font-display text-3xl text-gold-bright">{title}</h1>
      {!slug && <p className="mt-5">Selecione um evento no catálogo.</p>}
      {offer && <section className="app-panel mt-7 rounded-xl p-6">
        <p className="text-sm text-text-secondary">{offerCopy(offer, locale).shortDescription}</p>
        <dl className="mt-6 grid gap-4 border-t border-gold-dim/40 pt-5 sm:grid-cols-2">
          <div><dt className="text-xs text-text-muted">Modalidade</dt><dd>{offer.modality}</dd></div>
          <div><dt className="text-xs text-text-muted">Total</dt><dd className="font-display text-gold-bright">
            {new Intl.NumberFormat(locale, { style: "currency", currency: offer.currency }).format(offer.priceMinor / 100)}
          </dd></div>
        </dl>
        {status === "unauthenticated" && <p className="mt-6 text-sm text-text-secondary">
          Entre na sua conta MythStride para vincular a inscrição. <Link href="/login/" className="text-gold-bright underline">Entrar</Link>
        </p>}
        {order ? <div className="mt-6 rounded-lg border border-emerald/40 p-4" role="status">
          <p>Pedido {order.id}</p><p>Situação: {order.status}</p>
          <Link href="/my-registrations/" className="mt-3 inline-block text-gold-bright underline">Acompanhar inscrição</Link>
        </div> : <button type="button" className="button button--primary mt-6 w-full"
          disabled={!canCheckout || !token || pending} onClick={() => void confirm()}>
          {pending ? "Processando..." : canCheckout ? "Confirmar inscrição" : "Inscrição indisponível"}
        </button>}
        {offer.priceMinor > 0 && <p className="mt-3 text-xs text-text-muted">
          Pedidos pagos nesta fase exigem validação do pagamento pelo servidor.
        </p>}
      </section>}
      {error && <p role="alert" className="mt-5 rounded border border-hp-red/50 p-4 text-hp-red">{error}</p>}
    </div>
  </main>;
}
