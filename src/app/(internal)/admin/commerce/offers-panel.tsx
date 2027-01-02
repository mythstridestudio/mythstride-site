"use client";

import { useCallback, useState, type FormEvent } from "react";
import { Field } from "@/components/commerce/ui";
import { listAdminEvents } from "@/lib/api/admin-events";
import { adminCommerce, type AdminOffer, type Coupon } from "@/lib/api/commerce-admin";
import { digits, money, toLocalInput, toMinor } from "@/lib/commerce/format";
import { Message, Panel, Select, useAction, useLoad } from "./shared";

const blank = {
  eventoId: "", slug: "", sku: "", modality: "Running", price: "", stock: "", open: "", close: "",
  physical: "no", ptName: "", ptSummary: "", enName: "", enSummary: "", esName: "", esSummary: "",
};

export function OffersPanel({ token }: { token: string }) {
  const offers = useLoad(useCallback(() => adminCommerce.offers(token), [token]));
  const events = useLoad(useCallback(() => listAdminEvents(token), [token]));
  const action = useAction();
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const set = (key: keyof typeof blank) => (value: string) => setForm((current) => ({ ...current, [key]: value }));
  const text = (key: keyof typeof blank, title: string, required = true) => <Field label={title} required={required}
    value={form[key]} onChange={(e) => set(key)(e.target.value)} />;

  function create(event: FormEvent) {
    event.preventDefault();
    const priceMinor = toMinor(form.price);
    const stockTotal = Number(form.stock);
    if (priceMinor === null || !Number.isInteger(stockTotal) || stockTotal < 1 || !form.eventoId || !form.open) {
      void action.run(() => Promise.reject(new Error("invalid")), "");
      return;
    }
    const copy = (name: string, shortDescription: string) => ({ name: name.trim(), shortDescription: shortDescription.trim() });
    void action.run(() => adminCommerce.createOffer(token, {
      eventoId: form.eventoId, slug: form.slug.trim(), sku: form.sku.trim(),
      modality: form.modality as AdminOffer["modality"], currency: "BRL", priceMinor, stockTotal,
      hasPhysicalItem: form.physical === "yes", hasDigitalBenefit: true,
      salesOpenUtc: new Date(form.open).toISOString(),
      salesCloseUtc: form.close ? new Date(form.close).toISOString() : null,
      localizedContentJson: JSON.stringify({
        "pt-BR": copy(form.ptName, form.ptSummary), en: copy(form.enName, form.enSummary),
        es: copy(form.esName, form.esSummary),
      }),
    }), "Rascunho criado. Complete a logística antes de publicar.").then((ok) => {
      if (ok) { setForm(blank); offers.reload(); }
    });
  }

  return <div className="grid gap-5">
    <Message text={offers.error ?? events.error ?? action.message} />
    <Panel title="Ofertas">
      {offers.data?.length === 0 && <p className="text-sm">Nenhuma oferta.</p>}
      <ul className="grid gap-3">{offers.data?.map((offer) => <li key={offer.id}
        className="min-w-0 rounded-xl border border-gold-dim/45 p-4 text-sm">
        <p className="break-all font-display text-gold-bright">{offer.slug} · {money(offer.priceMinor)}</p>
        <p className="text-text-muted">{offer.sku} · {offer.modality} · {offer.hasPhysicalItem ? "físico" : "digital"} ·
          disponível {offer.stockTotal - offer.stockReserved - offer.stockSold} · {offer.published ? "publicada" : "rascunho"}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" className="button button--secondary" aria-expanded={editing === offer.id}
            onClick={() => setEditing(editing === offer.id ? null : offer.id)}>Logística e preço</button>
          <button type="button" className="button button--secondary" disabled={action.busy}
            onClick={() => void action.run(() => adminCommerce.setPublished(token, offer.id, !offer.published),
              offer.published ? "Oferta retirada." : "Oferta publicada.").then(() => offers.reload())}>
            {offer.published ? "Retirar do ar" : "Publicar"}
          </button>
        </div>
        {editing === offer.id && <LogisticsForm token={token} offer={offer}
          onSaved={() => { setEditing(null); offers.reload(); }} />}
      </li>)}</ul>
    </Panel>

    <Panel title="Nova oferta (rascunho)">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={create}>
        <Select label="Evento" value={form.eventoId} onChange={set("eventoId")}
          options={[["", "Selecione"], ...(events.data ?? []).map((item) => [item.id, item.nome] as const)]} />
        <Select label="Modalidade" value={form.modality} onChange={set("modality")}
          options={[["Running", "Corrida / caminhada"], ["Cycling", "Ciclismo"]]} />
        {text("slug", "Slug (ex.: prova-2027)")}
        {text("sku", "SKU")}
        {text("price", "Preço em R$")}
        {text("stock", "Estoque total")}
        <Field label="Abertura das vendas" type="datetime-local" required value={form.open} onChange={(e) => set("open")(e.target.value)} />
        <Field label="Encerramento (opcional)" type="datetime-local" value={form.close} onChange={(e) => set("close")(e.target.value)} />
        <Select label="Inclui item físico (medalha/kit)?" value={form.physical} onChange={set("physical")}
          options={[["no", "Não"], ["yes", "Sim"]]} />
        <span />
        {text("ptName", "Nome (PT-BR)")}{text("ptSummary", "Descrição curta (PT-BR)")}
        {text("enName", "Name (EN)")}{text("enSummary", "Short description (EN)")}
        {text("esName", "Nombre (ES)")}{text("esSummary", "Descripción breve (ES)")}
        <button className="button button--primary sm:col-span-2" disabled={action.busy}>Criar rascunho</button>
      </form>
    </Panel>
  </div>;
}

const reais = (minor: number | null) => (minor === null ? "" : (minor / 100).toFixed(2));

function LogisticsForm({ token, offer, onSaved }: { token: string; offer: AdminOffer; onSaved: () => void }) {
  const action = useAction();
  const [form, setForm] = useState({
    price: reais(offer.priceMinor), stock: String(offer.stockTotal), origin: offer.originPostalCode ?? "",
    packaging: offer.packagingType ?? "", height: String(offer.packageHeightCm ?? ""),
    width: String(offer.packageWidthCm ?? ""), length: String(offer.packageLengthCm ?? ""),
    packagingWeight: String(offer.packagingWeightGrams || ""), declared: reais(offer.declaredValueMinor),
    mode: offer.shippingMode as string, fixed: reais(offer.fixedShippingMinor), subsidy: reais(offer.shippingSubsidyMinor),
    freeAbove: reais(offer.freeShippingThresholdMinor), states: offer.allowedStates ?? "",
    pickup: offer.pickupEnabled ? "yes" : "no", instructions: offer.pickupInstructions ?? "",
    trigger: offer.fulfillmentTrigger as string, shipAfter: toLocalInput(offer.shipAfterUtc),
    enrollment: offer.requiresEnrollment ? "yes" : "no", taxId: offer.requiresTaxId ? "yes" : "no",
  });
  const [items, setItems] = useState(offer.items.map((item) => ({
    sku: item.sku, name: item.name, quantity: String(item.quantity), weight: String(item.unitWeightGrams),
  })));
  const set = (key: keyof typeof form) => (value: string) => setForm((current) => ({ ...current, [key]: value }));
  const text = (key: keyof typeof form, title: string) => <Field label={title} value={form[key]}
    onChange={(e) => set(key)(e.target.value)} />;
  const optionalInt = (value: string) => (value.trim() ? Number(value) : null);
  const optionalMoney = (value: string) => (value.trim() ? toMinor(value) : null);

  function save(event: FormEvent) {
    event.preventDefault();
    void action.run(() => adminCommerce.updateOffer(token, offer.id, {
      priceMinor: toMinor(form.price) ?? offer.priceMinor,
      stockTotal: Number(form.stock) || offer.stockTotal,
      originPostalCode: digits(form.origin) || null,
      packagingType: form.packaging.trim() || null,
      packageHeightCm: optionalInt(form.height), packageWidthCm: optionalInt(form.width),
      packageLengthCm: optionalInt(form.length), packagingWeightGrams: Number(form.packagingWeight) || 0,
      declaredValueMinor: optionalMoney(form.declared),
      shippingMode: form.mode as AdminOffer["shippingMode"],
      fixedShippingMinor: toMinor(form.fixed) ?? 0, shippingSubsidyMinor: toMinor(form.subsidy) ?? 0,
      freeShippingThresholdMinor: optionalMoney(form.freeAbove), allowedStates: form.states.trim() || null,
      pickupEnabled: form.pickup === "yes", pickupInstructions: form.instructions.trim() || null,
      fulfillmentTrigger: form.trigger as AdminOffer["fulfillmentTrigger"],
      shipAfterUtc: form.shipAfter ? new Date(form.shipAfter).toISOString() : null,
      requiresEnrollment: form.enrollment === "yes", requiresTaxId: form.taxId === "yes",
      items: items.map((item) => ({
        sku: item.sku.trim(), name: item.name.trim(), quantity: Number(item.quantity), unitWeightGrams: Number(item.weight),
      })),
    }), "Salvo.").then((ok) => { if (ok) onSaved(); });
  }

  return <form className="mt-4 grid gap-4 border-t border-gold-dim/40 pt-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={save}>
    <div className="sm:col-span-2 lg:col-span-3"><Message text={action.message} /></div>
    {text("price", "Preço em R$")}{text("stock", "Estoque total")}
    <Select label="Inscrição exige compra?" value={form.enrollment} onChange={set("enrollment")}
      options={[["no", "Não (entrada gratuita continua)"], ["yes", "Sim"]]} />
    <Select label="Coletar CPF?" value={form.taxId} onChange={set("taxId")} options={[["no", "Não"], ["yes", "Sim"]]} />
    {offer.hasPhysicalItem && <>
      <p className="text-xs text-text-muted sm:col-span-2 lg:col-span-3">Use somente medidas e pesos reais, conferidos na balança.</p>
      {text("origin", "CEP de origem")}{text("packaging", "Tipo de embalagem")}
      {text("packagingWeight", "Peso da embalagem (g)")}
      {text("height", "Altura (cm)")}{text("width", "Largura (cm)")}{text("length", "Comprimento (cm)")}
      {text("declared", "Valor declarado (R$)")}
      <Select label="Regra de frete" value={form.mode} onChange={set("mode")}
        options={[["Calculated", "Calculado"], ["Fixed", "Fixo"], ["Free", "Grátis"], ["Subsidized", "Subsidiado"]]} />
      {text("fixed", "Frete fixo (R$)")}{text("subsidy", "Subsídio (R$)")}{text("freeAbove", "Grátis acima de (R$)")}
      {text("states", "UFs atendidas (vazio = todas)")}
      <Select label="Retirada presencial" value={form.pickup} onChange={set("pickup")} options={[["no", "Não"], ["yes", "Sim"]]} />
      {text("instructions", "Instruções de retirada")}
      <Select label="Enviar quando" value={form.trigger} onChange={set("trigger")} options={[
        ["AfterPayment", "Após o pagamento"], ["AfterChallengeCompletion", "Após concluir o desafio"],
        ["ScheduledDate", "Em data programada"]]} />
      {form.trigger === "ScheduledDate" && <Field label="Data programada" type="datetime-local" required
        value={form.shipAfter} onChange={(e) => set("shipAfter")(e.target.value)} />}
      <fieldset className="grid gap-3 sm:col-span-2 lg:col-span-3">
        <legend className="mb-2 text-sm">Itens do kit</legend>
        {items.map((item, index) => {
          const change = (key: keyof typeof item, value: string) => setItems((current) =>
            current.map((row, position) => (position === index ? { ...row, [key]: value } : row)));
          return <div key={index} className="grid gap-2 sm:grid-cols-[1fr_2fr_6rem_8rem_auto] sm:items-end">
            <Field label="SKU" required value={item.sku} onChange={(e) => change("sku", e.target.value)} />
            <Field label="Item" required value={item.name} onChange={(e) => change("name", e.target.value)} />
            <Field label="Qtd." type="number" min={1} required value={item.quantity} onChange={(e) => change("quantity", e.target.value)} />
            <Field label="Peso (g)" type="number" min={1} required value={item.weight} onChange={(e) => change("weight", e.target.value)} />
            <button type="button" className="min-h-11 text-sm text-text-muted underline"
              onClick={() => setItems((current) => current.filter((_, position) => position !== index))}>Remover</button>
          </div>;
        })}
        <button type="button" className="button button--secondary justify-self-start"
          onClick={() => setItems((current) => [...current, { sku: "", name: "", quantity: "1", weight: "" }])}>
          Adicionar item
        </button>
      </fieldset>
    </>}
    <button className="button button--primary sm:col-span-2 lg:col-span-3" disabled={action.busy}>Salvar</button>
  </form>;
}

const noCoupon = { code: "", kind: "Percent", value: "", max: "", perPlayer: "1", minimum: "", ends: "" };

export function CouponsPanel({ token }: { token: string }) {
  const coupons = useLoad(useCallback(() => adminCommerce.coupons(token), [token]));
  const action = useAction();
  const [form, setForm] = useState(noCoupon);
  const set = (key: keyof typeof noCoupon) => (value: string) => setForm((current) => ({ ...current, [key]: value }));

  function create(event: FormEvent) {
    event.preventDefault();
    const value = form.kind === "Fixed" ? toMinor(form.value) ?? 0 : Number(form.value) || 0;
    void action.run(() => adminCommerce.createCoupon(token, {
      code: form.code.trim(), kind: form.kind as Coupon["kind"], value, offerId: null,
      startsAtUtc: new Date().toISOString(), endsAtUtc: form.ends ? new Date(form.ends).toISOString() : null,
      maxRedemptions: form.max ? Number(form.max) : null, maxPerPlayer: Number(form.perPlayer) || 1,
      minSubtotalMinor: toMinor(form.minimum) ?? 0,
    }), "Cupom criado.").then((ok) => { if (ok) { setForm(noCoupon); coupons.reload(); } });
  }

  return <div className="grid gap-5">
    <Message text={coupons.error ?? action.message} />
    <Panel title="Cupons">
      {coupons.data?.length === 0 && <p className="text-sm">Nenhum cupom.</p>}
      <ul className="grid gap-2 text-sm">{coupons.data?.map((coupon) => <li key={coupon.id}
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold-dim/45 p-3">
        <span className="break-all">{coupon.code} · {coupon.kind === "Percent" ? `${coupon.value}%`
          : coupon.kind === "Fixed" ? money(coupon.value) : "frete grátis"} · usados {coupon.redeemed}
          {coupon.maxRedemptions ? ` de ${coupon.maxRedemptions}` : ""}{coupon.active ? "" : " · desativado"}</span>
        {coupon.active && <button type="button" className="button button--secondary" disabled={action.busy}
          onClick={() => void action.run(() => adminCommerce.deactivateCoupon(token, coupon.id), "Cupom desativado.")
            .then(() => coupons.reload())}>Desativar</button>}
      </li>)}</ul>
    </Panel>
    <Panel title="Novo cupom">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={create}>
        <Field label="Código" required minLength={3} maxLength={40} value={form.code} onChange={(e) => set("code")(e.target.value.toUpperCase())} />
        <Select label="Tipo" value={form.kind} onChange={set("kind")}
          options={[["Percent", "Percentual"], ["Fixed", "Valor fixo"], ["FreeShipping", "Frete grátis"]]} />
        {form.kind !== "FreeShipping" && <Field label={form.kind === "Percent" ? "Percentual" : "Valor (R$)"} required
          value={form.value} onChange={(e) => set("value")(e.target.value)} />}
        <Field label="Usos no total (opcional)" type="number" min={1} value={form.max} onChange={(e) => set("max")(e.target.value)} />
        <Field label="Usos por pessoa" type="number" min={1} max={100} value={form.perPlayer} onChange={(e) => set("perPlayer")(e.target.value)} />
        <Field label="Subtotal mínimo (R$)" value={form.minimum} onChange={(e) => set("minimum")(e.target.value)} />
        <Field label="Válido até (opcional)" type="datetime-local" value={form.ends} onChange={(e) => set("ends")(e.target.value)} />
        <button className="button button--primary sm:col-span-2" disabled={action.busy}>Criar cupom</button>
      </form>
    </Panel>
  </div>;
}
