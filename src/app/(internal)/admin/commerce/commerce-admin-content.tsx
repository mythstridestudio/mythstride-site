"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { listAdminEvents, type AdminEvent } from "@/lib/api/admin-events";
import { createCommerceOffer, listAdminCommerceOffers, listAdminCommerceOrders,
  publishCommerceOffer, type AdminCommerceOffer, type AdminCommerceOrder } from "@/lib/api/commerce";

const paymentLabels: Record<number, string> = {
  0: "Pendente", 1: "Processando", 2: "Aprovado", 3: "Falhou", 4: "Expirou",
  5: "Cancelado", 6: "Reembolsado", 7: "Parcialmente reembolsado", 8: "Chargeback",
};
const orderLabels: Record<number, string> = { 0: "Pendente", 1: "Confirmado", 2: "Cancelado", 3: "Reembolsado" };

export default function CommerceAdminContent({ token }: { token: string }) {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [offers, setOffers] = useState<AdminCommerceOffer[]>([]);
  const [orders, setOrders] = useState<AdminCommerceOrder[]>([]);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [eventId, setEventId] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [modality, setModality] = useState<"Running" | "Cycling">("Running");
  const [price, setPrice] = useState("0.00");
  const [stock, setStock] = useState("100");
  const [openDate, setOpenDate] = useState("");
  const [closeDate, setCloseDate] = useState("");
  const [physical, setPhysical] = useState(false);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [enTitle, setEnTitle] = useState("");
  const [enSummary, setEnSummary] = useState("");
  const [esTitle, setEsTitle] = useState("");
  const [esSummary, setEsSummary] = useState("");

  const reload = useCallback(async (nextPage: number) => {
    const [eventList, offerList, orderList] = await Promise.all([
      listAdminEvents(token), listAdminCommerceOffers(token), listAdminCommerceOrders(token, nextPage),
    ]);
    setEvents(eventList); setOffers(offerList); setOrders(orderList); setPage(nextPage);
  }, [token]);

  useEffect(() => {
    let active = true;
    Promise.all([listAdminEvents(token), listAdminCommerceOffers(token), listAdminCommerceOrders(token, 1)])
      .then(([eventList, offerList, orderList]) => {
        if (!active) return;
        setEvents(eventList); setOffers(offerList); setOrders(orderList);
      }).catch(() => { if (active) setMessage("Falha ao carregar dados comerciais."); });
    return () => { active = false; };
  }, [token]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const validPrice = /^\d+(?:\.\d{1,2})?$/.test(price);
    const [major, cents = ""] = price.split(".");
    const priceMinor = Number(major) * 100 + Number(cents.padEnd(2, "0"));
    const total = Number(stock);
    if (!validPrice || !Number.isSafeInteger(priceMinor) || priceMinor < 0 ||
      !Number.isInteger(total) || total < 1 || !openDate || !eventId || !title.trim() || !summary.trim() ||
      !enTitle.trim() || !enSummary.trim() || !esTitle.trim() || !esSummary.trim()) {
      setMessage("Confira preço, estoque, data e descrição antes de salvar."); return;
    }
    setBusy(true); setMessage("");
    try {
      const result = await createCommerceOffer(token, {
        eventoId: eventId, slug, sku, modality, currency: "BRL", priceMinor,
        stockTotal: total, hasPhysicalItem: physical, hasDigitalBenefit: true,
        salesOpenUtc: new Date(openDate).toISOString(),
        salesCloseUtc: closeDate ? new Date(closeDate).toISOString() : null,
        localizedContentJson: JSON.stringify({
          "pt-BR": { name: title.trim(), shortDescription: summary.trim() },
          en: { name: enTitle.trim(), shortDescription: enSummary.trim() },
          es: { name: esTitle.trim(), shortDescription: esSummary.trim() },
        }),
      });
      setMessage(`Oferta ${result.slug} criada como rascunho. Revise preço, modalidade e traduções antes de publicar.`);
      await reload(1);
    } catch { setMessage("A API recusou a oferta. Confira slug, SKU e evento."); }
    finally { setBusy(false); }
  }

  async function publish(id: string) {
    if (busy) return;
    setBusy(true);
    try { await publishCommerceOffer(token, id); await reload(page); setMessage("Oferta publicada."); }
    catch { setMessage("Não foi possível publicar a oferta."); }
    finally { setBusy(false); }
  }

  return <div className="space-y-9">
    <header className="border-b border-gold-dim/35 pb-5">
      <p className="text-xs uppercase tracking-[.2em] text-fiery-orange">MythStride · Comércio</p>
      <h1 className="mt-2 font-display text-3xl text-gold-bright">Commerce</h1>
      <p className="mt-2 text-sm text-text-secondary">Ofertas, estoque e pedidos confirmados pelo backend.</p>
      <p className="mt-3 rounded-lg border border-gold-dim/45 p-3 text-sm text-gold-muted">Lançamento comercial bloqueado até a validação do gateway e dos controles financeiros.</p>
    </header>
    {message && <p role="status" className="rounded-lg border border-gold-dim/45 p-3 text-sm">{message}</p>}
    <section className="app-panel rounded-xl p-5 sm:p-7" aria-labelledby="new-offer-title">
      <h2 id="new-offer-title" className="font-display text-2xl text-gold-bright">Nova oferta</h2>
      <form onSubmit={(event) => void create(event)} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm">Evento existente<select required className="myth-input" value={eventId} onChange={e => setEventId(e.target.value)}><option value="">Selecione</option>{events.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}</select></label>
        <label className="grid gap-2 text-sm">Modalidade<select className="myth-input" value={modality} onChange={e => setModality(e.target.value as "Running" | "Cycling")}><option value="Running">Running / caminhada</option><option value="Cycling">Cycling</option></select></label>
        <label className="grid gap-2 text-sm">Slug<input required className="myth-input" value={slug} onChange={e => setSlug(e.target.value)} placeholder="evento-2027" /></label>
        <label className="grid gap-2 text-sm">SKU<input required className="myth-input" value={sku} onChange={e => setSku(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Preço em BRL<input required className="myth-input" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Estoque total<input required type="number" min="1" className="myth-input" value={stock} onChange={e => setStock(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Abertura de vendas<input required type="datetime-local" className="myth-input" value={openDate} onChange={e => setOpenDate(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Encerramento opcional<input type="datetime-local" className="myth-input" value={closeDate} onChange={e => setCloseDate(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Nome PT-BR<input required className="myth-input" value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Descrição curta PT-BR<input required className="myth-input" value={summary} onChange={e => setSummary(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Name EN<input required className="myth-input" value={enTitle} onChange={e => setEnTitle(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Short description EN<input required className="myth-input" value={enSummary} onChange={e => setEnSummary(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Nombre ES<input required className="myth-input" value={esTitle} onChange={e => setEsTitle(e.target.value)} /></label>
        <label className="grid gap-2 text-sm">Descripción breve ES<input required className="myth-input" value={esSummary} onChange={e => setEsSummary(e.target.value)} /></label>
        <label className="flex items-center gap-3 text-sm sm:col-span-2"><input type="checkbox" checked={physical} onChange={e => setPhysical(e.target.checked)} /> Medalha física (checkout suspenso até frete e endereço)</label>
        <button disabled={busy} className="button button--primary sm:col-span-2">{busy ? "Salvando..." : "Criar rascunho"}</button>
      </form>
    </section>
    <section aria-labelledby="offers-title">
      <h2 id="offers-title" className="font-display text-2xl text-gold-bright">Ofertas</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-2">{offers.map(offer => <article key={offer.id} className="app-panel rounded-xl p-5">
        <h3 className="font-display text-lg text-gold-bright">{offer.slug}</h3>
        <p className="mt-2 text-sm text-text-secondary">{offer.sku} · {offer.modality} · {offer.currency} {(offer.priceMinor / 100).toFixed(2)}</p>
        <p className="mt-2 text-sm">Disponível: {offer.stockTotal - offer.stockReserved - offer.stockSold} · Reservado: {offer.stockReserved} · Vendido: {offer.stockSold}</p>
        {offer.published ? <p className="mt-3 text-xs text-emerald">Publicada</p> : <button type="button" disabled={busy} onClick={() => void publish(offer.id)} className="button button--secondary mt-4">Publicar oferta</button>}
      </article>)}</div>
    </section>
    <section aria-labelledby="orders-title">
      <h2 id="orders-title" className="font-display text-2xl text-gold-bright">Pedidos</h2>
      <div className="mt-4 space-y-3">{orders.map(order => <article key={order.id} className="app-panel rounded-xl p-5 text-sm">
        <p className="font-display text-gold-bright">{order.playerName ?? order.jogadorId} · {order.email ?? "Sem e-mail"}</p>
        <p className="mt-2 break-all text-text-muted">Pedido {order.id} · Jogador {order.jogadorId}</p>
        <p className="mt-2">{order.currency} {(order.priceMinor / 100).toFixed(2)} · Pedido: {orderLabels[order.status] ?? order.status} · Pagamento: {order.paymentStatus == null ? "Gratuito" : paymentLabels[order.paymentStatus] ?? order.paymentStatus}</p>
      </article>)}</div>
      <div className="mt-5 flex gap-3"><button type="button" className="button button--secondary" disabled={page <= 1} onClick={() => void reload(page - 1)}>Anterior</button><span className="self-center text-sm">Página {page}</span><button type="button" className="button button--secondary" disabled={orders.length < 50} onClick={() => void reload(page + 1)}>Próxima</button></div>
    </section>
  </div>;
}
