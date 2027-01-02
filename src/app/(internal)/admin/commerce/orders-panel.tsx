"use client";

import { useCallback, useState } from "react";
import { Field } from "@/components/commerce/ui";
import {
  adminCommerce, type AdminOrderDetail, type OrderFilters, type PersonalData,
} from "@/lib/api/commerce-admin";
import { dateTime, money, toMinor } from "@/lib/commerce/format";
import {
  Message, Panel, Select, deliveryLabels, label, orderLabels, paymentLabels, useAction, useLoad,
} from "./shared";

const options = (map: Record<string, string>) => [["", "Todos"], ...Object.entries(map)] as const;

export default function OrdersPanel({ token }: { token: string }) {
  const [filters, setFilters] = useState<OrderFilters>({});
  const [draft, setDraft] = useState<OrderFilters>({});
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const list = useLoad(useCallback(() => adminCommerce.orders(token, filters, page), [token, filters, page]));
  const action = useAction();

  async function download(kind: "finance" | "shipping") {
    await action.run(async () => {
      const csv = await adminCommerce.exportCsv(token, kind, filters);
      const link = document.createElement("a");
      // The byte-order mark keeps accents readable in spreadsheets.
      link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
      link.download = `commerce-${kind}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
    }, "Arquivo gerado. Ele contém dados comerciais: guarde com cuidado.");
  }

  const total = list.data?.total ?? 0;

  return <div className="grid gap-5">
    <Message text={list.error ?? action.message} />
    <Panel title="Pedidos">
      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => {
        event.preventDefault(); setPage(1); setFilters(draft);
      }}>
        <Field label="Buscar (pedido, nome, e-mail, SKU)" maxLength={100} value={draft.search ?? ""}
          onChange={(e) => setDraft({ ...draft, search: e.target.value })} />
        <Select label="Pedido" value={draft.status ?? ""} options={options(orderLabels)}
          onChange={(status) => setDraft({ ...draft, status })} />
        <Select label="Pagamento" value={draft.paymentStatus ?? ""} options={options(paymentLabels)}
          onChange={(paymentStatus) => setDraft({ ...draft, paymentStatus })} />
        <Select label="Entrega" value={draft.deliveryStatus ?? ""} options={options(deliveryLabels)}
          onChange={(deliveryStatus) => setDraft({ ...draft, deliveryStatus })} />
        <button className="button button--primary sm:col-span-2 lg:col-span-4">Filtrar</button>
      </form>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="button button--secondary" disabled={action.busy}
          onClick={() => void download("finance")}>Exportar financeiro</button>
        <button type="button" className="button button--secondary" disabled={action.busy}
          onClick={() => void download("shipping")}>Exportar para envio</button>
      </div>
      {list.data && total === 0 && <p className="text-sm">Nenhum pedido encontrado.</p>}
      <ul className="grid gap-3">{list.data?.items.map((order) => <li key={order.id}
        className="min-w-0 rounded-xl border border-gold-dim/45 p-4 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-gold-bright">{order.participantName ?? "Sem nome"} · {money(order.totalMinor)}</p>
            <p className="break-all text-text-muted">{order.sku} · {order.email ?? "—"} · {dateTime(order.createdAtUtc)}</p>
            <p>Pedido: {label(orderLabels, order.status)} · Pagamento: {label(paymentLabels, order.paymentStatus)} · Entrega: {label(deliveryLabels, order.deliveryStatus)}
              {order.underReview && <span className="text-hp-red"> · EM ANÁLISE</span>}</p>
          </div>
          <button type="button" className="button button--secondary" aria-expanded={selected === order.id}
            onClick={() => setSelected(selected === order.id ? null : order.id)}>
            {selected === order.id ? "Fechar" : "Detalhes"}
          </button>
        </div>
        {selected === order.id && <OrderDetail token={token} id={order.id} onChanged={list.reload} />}
      </li>)}</ul>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="button button--secondary" disabled={page <= 1}
          onClick={() => setPage(page - 1)}>Anterior</button>
        <span className="text-sm">Página {page} · {total} pedido(s)</span>
        <button type="button" className="button button--secondary" disabled={page * 25 >= total}
          onClick={() => setPage(page + 1)}>Próxima</button>
      </div>
    </Panel>
  </div>;
}

function OrderDetail({ token, id, onChanged }: { token: string; id: string; onChanged: () => void }) {
  const detail = useLoad<AdminOrderDetail>(useCallback(() => adminCommerce.order(token, id), [token, id]));
  const action = useAction();
  const [personal, setPersonal] = useState<PersonalData | null>(null);
  const [amount, setAmount] = useState("");
  const [otp, setOtp] = useState("");
  const [amountError, setAmountError] = useState<string | undefined>();
  const data = detail.data;

  const done = () => { detail.reload(); onChanged(); };

  return <div className="mt-4 grid gap-4 border-t border-gold-dim/40 pt-4">
    <Message text={detail.error ?? action.message} />
    {data && <>
      {!data.ledgerIntact && <p role="alert" className="text-hp-red">A trilha financeira deste pedido foi alterada. Investigue.</p>}
      <ul className="grid gap-1 text-xs text-text-secondary">{data.ledger.map((entry) => <li key={entry.sequence}>
        {dateTime(entry.occurredAtUtc)} · {entry.type}{entry.amountMinor ? ` · ${money(entry.amountMinor)}` : ""}{entry.detail ? ` · ${entry.detail}` : ""}
      </li>)}</ul>
      {data.payments.map((payment) => <p key={payment.providerPaymentId} className="break-all text-xs">
        Provedor {payment.providerPaymentId}: {label(paymentLabels, payment.status)} · {money(payment.amountMinor)} · taxa {money(payment.feeMinor)}
        {payment.cardLast4 ? ` · ${payment.cardBrand ?? "cartão"} final ${payment.cardLast4} (${payment.installments}x)` : ""}
      </p>)}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="button button--secondary" onClick={() => {
          void action.run(async () => setPersonal(await adminCommerce.personalData(token, id)), "Acesso registrado.");
        }}>Ver dados de entrega</button>
        <button type="button" className="button button--secondary" disabled={action.busy}
          onClick={() => void action.run(() => adminCommerce.reconcile(token, id), "Consultado no provedor.").then(done)}>
          Conciliar
        </button>
      </div>
      {personal && <div className="rounded-lg border border-gold-dim/45 p-3">
        <p>{personal.participantName} · {personal.participantEmail} · {personal.participantPhone ?? "sem telefone"}</p>
        <p>CPF: {personal.taxId ?? (personal.taxIdLast2 ? `final ${personal.taxIdLast2}` : "não coletado")}</p>
        {personal.address && <p className="break-words">{Object.values(personal.address).filter(Boolean).join(", ")}</p>}
      </div>}
      {data.order.status === "Confirmed" && data.payments.length > 0 && <form
        className="grid gap-3 sm:grid-cols-3 sm:items-end" onSubmit={(event) => {
          event.preventDefault();
          const minor = amount.trim() ? toMinor(amount) : null;
          // A mistyped amount must never turn into a full refund.
          setAmountError(amount.trim() && !minor ? "Valor inválido." : undefined);
          if (amount.trim() && !minor) return;
          if (!window.confirm(`Reembolsar ${minor ? money(minor) : "o valor total restante"}?`)) return;
          void action.run(() => adminCommerce.refund(token, id, minor, data.refundedMinor, otp),
            "Reembolso solicitado ao provedor.")
            .then(() => { setOtp(""); done(); });
        }}>
        <Field label="Reembolso em R$ (vazio = total)" inputMode="decimal" value={amount}
          error={amountError} onChange={(e) => setAmount(e.target.value)} />
        <Field label="Código do autenticador" inputMode="numeric" maxLength={6} required value={otp}
          onChange={(e) => setOtp(e.target.value)} />
        <button className="button button--secondary" disabled={action.busy}>Reembolsar</button>
        {data.refundedMinor > 0 && <p className="text-xs text-text-muted sm:col-span-3">
          Já reembolsado: {money(data.refundedMinor)}
        </p>}
      </form>}
    </>}
  </div>;
}
