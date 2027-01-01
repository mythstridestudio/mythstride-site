"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { commerceFailure } from "@/lib/api/commerce";

const reasons: Record<string, string> = {
  NotOperator: "Sua conta não está autorizada para esta operação.",
  StepUpRequired: "Libere as ações sensíveis com o código do autenticador, no topo da página.",
  Changed: "O valor já reembolsado mudou. Atualize o pedido e confira antes de tentar de novo.",
  CodeRequired: "Informe um código válido e ainda não usado do autenticador.",
  Locked: "Muitas tentativas. Aguarde 15 minutos.",
  Refused: "A operação foi recusada no estado atual.",
  Unavailable: "Serviço indisponível. Nada foi alterado.",
  LogisticsIncomplete: "Faltam dados logísticos reais (origem, embalagem, medidas, pesos, valor declarado).",
  NoShippingProvider: "Nenhum provedor de frete configurado.",
  SlugOrSkuTaken: "Slug ou SKU já utilizado.",
  CodeTaken: "Já existe um cupom com esse código.",
  OrderNotConfirmed: "O pedido não está confirmado.",
  NotPaid: "O pedido não está pago.",
  UnderReview: "O pedido está em análise.",
  AddressErased: "O endereço foi apagado por exclusão de conta.",
  ScheduledDate: "A data programada de envio ainda não chegou.",
  ChallengeNotCompleted: "O participante ainda não concluiu o desafio.",
  InvalidTransition: "Essa mudança de etapa não é permitida.",
  AlreadyResolved: "Revisão já encerrada.",
};

export const reasonText = (reason: string) => reasons[reason] ?? reason;

export function adminError(caught: unknown) {
  // Raised by a form before anything is sent.
  if (caught instanceof Error && caught.message === "invalid") return "Confira os campos do formulário.";
  const { status, reason, field } = commerceFailure(caught);
  if (reason) return reasonText(reason);
  if (field) return `A API recusou o campo "${field}".`;
  return status === 0 ? "Sem conexão com a API." : `A API recusou a operação (${status}).`;
}

/** Loads on mount and on demand; a failure is shown, never swallowed. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    load().then((value) => { if (live) { setData(value); setError(null); } })
      .catch((caught) => { if (live) setError(adminError(caught)); });
    return () => { live = false; };
  }, [load, round]);

  const reload = useCallback(() => setRound((value) => value + 1), []);
  return { data, error, reload };
}

/** Runs one action at a time and reports how it ended. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>, done = "Feito.") {
    if (busy) return false;
    setBusy(true); setMessage(null);
    try { await action(); setMessage(done); return true; }
    catch (caught) { setMessage(adminError(caught)); return false; }
    finally { setBusy(false); }
  }

  return { busy, message, run };
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="app-panel min-w-0 rounded-xl p-5 sm:p-6">
    <h2 className="font-display text-xl text-gold-bright">{title}</h2>
    <div className="mt-4 grid min-w-0 gap-4">{children}</div>
  </section>;
}

export function Message({ text }: { text: string | null }) {
  return text ? <p role="status" className="rounded-lg border border-gold-dim/45 p-3 text-sm">{text}</p> : null;
}

export function Select({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly (readonly [string, string])[];
}) {
  return <label className="grid min-w-0 gap-2 text-sm"><span>{label}</span>
    <select className="myth-input w-full min-w-0" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </label>;
}

export const orderLabels = { Pending: "Pendente", Confirmed: "Confirmado", Cancelled: "Cancelado", Refunded: "Reembolsado" };
export const paymentLabels = {
  Pending: "Pendente", Processing: "Em análise", Approved: "Aprovado", Failed: "Recusado", Expired: "Expirado",
  Cancelled: "Cancelado", Refunded: "Reembolsado", PartiallyRefunded: "Reembolso parcial", Chargeback: "Chargeback",
};
export const deliveryLabels = {
  NotRequired: "Sem entrega", Pending: "Aguardando", Preparing: "Em separação", ReadyToShip: "Pronto",
  Shipped: "Enviado", Delivered: "Entregue", Returned: "Devolvido",
};
export const label = (map: Record<string, string>, key: string | null | undefined) => (key ? map[key] ?? key : "—");
