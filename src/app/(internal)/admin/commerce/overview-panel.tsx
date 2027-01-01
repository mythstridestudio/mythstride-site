"use client";

import { useCallback, useState } from "react";
import { adminCommerce } from "@/lib/api/commerce-admin";
import { Field } from "@/components/commerce/ui";
import { money } from "@/lib/commerce/format";
import { Message, Panel, deliveryLabels, label, orderLabels, paymentLabels, useAction, useLoad } from "./shared";

export default function OverviewPanel({ token }: { token: string }) {
  const summary = useLoad(useCallback(() => adminCommerce.summary(token), [token]));
  const status = useLoad(useCallback(() => adminCommerce.status(token), [token]));
  const action = useAction();
  const [otp, setOtp] = useState("");
  const [enrollmentCode, setEnrollmentCode] = useState("");
  const [secret, setSecret] = useState<{ secret: string; otpAuthUri: string } | null>(null);
  const [code, setCode] = useState("");
  const switches = status.data?.switches;
  const data = summary.data;

  const cards = data ? [
    ["Faturamento", data.revenueMinor], ["Produtos", data.productMinor], ["Descontos", data.discountMinor],
    ["Frete cobrado", data.shippingChargedMinor], ["Custo logístico", data.shippingCostMinor],
    ["Taxas", data.feeMinor], ["Reembolsos parciais", data.partialRefundMinor],
    ["Líquido estimado", data.estimatedNetMinor],
  ] as const : [];

  return <div className="grid gap-5">
    <Message text={summary.error ?? status.error ?? action.message} />
    <Panel title="Situação">
      {switches && <>
        <p className={`text-sm ${switches.stopped ? "text-hp-red" : ""}`}>
          {switches.stopped ? "PARADA DE EMERGÊNCIA ATIVA" : [
            `Checkout ${switches.checkout && switches.enrollmentRelease ? "ligado" : "desligado"}`,
            `pagamentos ${switches.paymentCreation ? "ligados" : "desligados"}`,
            `reembolsos ${switches.refunds ? "ligados" : "desligados"}`,
          ].join(" · ")}
        </p>
        {switches.stopped ? <div className="flex flex-wrap items-end gap-3">
          <Field label="Código do autenticador" inputMode="numeric" maxLength={6} value={otp}
            onChange={(e) => setOtp(e.target.value)} />
          <button type="button" className="button button--secondary" disabled={action.busy}
            onClick={() => void action.run(() => adminCommerce.resume(token, otp), "Operação retomada.")
              .then(() => { setOtp(""); status.reload(); })}>Retomar</button>
        </div> : <button type="button" className="button button--secondary" disabled={action.busy}
          onClick={() => {
            if (window.confirm("Parar vendas, pagamentos, liberações e reembolsos agora?"))
              void action.run(() => adminCommerce.stop(token), "Operação parada.").then(() => status.reload());
          }}>Parada de emergência</button>}
      </>}
      {data && (data.openReviews > 0 || data.deadLetters > 0) && <p role="alert" className="text-sm text-hp-red">
        {data.openReviews} revisão(ões) aberta(s) · {data.deadLetters} notificação(ões) sem processamento.
      </p>}
    </Panel>

    {data && <>
      <Panel title="Financeiro (pedidos confirmados)">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {cards.map(([title, value]) => <div key={title}>
            <dt className="text-xs text-text-muted">{title}</dt>
            <dd className="font-display text-gold-bright">{money(value)}</dd>
          </div>)}
        </dl>
        <p className="text-xs text-text-muted">O líquido usa o frete cotado e não considera tributos.</p>
      </Panel>
      <Panel title="Pedidos, pagamentos e entregas">
        <p className="text-sm">Pedidos: {Object.entries(data.orders).map(([k, v]) => `${label(orderLabels, k)} ${v}`).join(" · ") || "nenhum"}</p>
        <p className="text-sm">Pagamentos: {Object.entries(data.payments).map(([k, v]) => `${label(paymentLabels, k)} ${v.count} (${money(v.amountMinor)})`).join(" · ") || "nenhum"}</p>
        <p className="text-sm">Entregas: {Object.entries(data.deliveries).map(([k, v]) => `${label(deliveryLabels, k)} ${v}`).join(" · ") || "nenhuma"}</p>
      </Panel>
      <Panel title="Estoque e reservas">
        {data.stock.length === 0 && <p className="text-sm">Nenhuma oferta.</p>}
        <ul className="grid gap-2 text-sm">{data.stock.map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-2">
          <span className="break-all">{item.sku}</span>
          <span>Disponível {item.available} · Reservado {item.stockReserved} · Vendido {item.stockSold} de {item.stockTotal}</span>
        </li>)}</ul>
      </Panel>
    </>}

    {status.data && <Panel title="Segundo fator financeiro">
      {!status.data.financeOperator ? <p className="text-sm">Sua conta não está na lista de operadores financeiros do servidor.</p>
        : status.data.mfaEnrolled ? <p className="text-sm text-emerald">Autenticador configurado.</p>
          : !secret ? <form className="grid gap-3 sm:max-w-md" onSubmit={(event) => {
            event.preventDefault();
            void action.run(async () => setSecret(await adminCommerce.enrollMfa(token, enrollmentCode)),
              "Adicione a chave ao autenticador e confirme.");
          }}>
            <Field label="Código de cadastro (definido no servidor)" type="password" autoComplete="off" required
              value={enrollmentCode} onChange={(e) => setEnrollmentCode(e.target.value)} />
            <button className="button button--secondary" disabled={action.busy}>Gerar chave</button>
          </form> : <form className="grid gap-3 sm:max-w-md" onSubmit={(event) => {
            event.preventDefault();
            void action.run(() => adminCommerce.confirmMfa(token, code), "Autenticador confirmado.").then((ok) => {
              if (ok) { setSecret(null); status.reload(); }
            });
          }}>
            <p className="text-sm">Chave (mostrada só agora): <code className="break-all text-gold-bright">{secret.secret}</code></p>
            <Field label="Código de 6 dígitos" inputMode="numeric" maxLength={6} required value={code}
              onChange={(e) => setCode(e.target.value)} />
            <button className="button button--secondary" disabled={action.busy}>Confirmar</button>
          </form>}
    </Panel>}
  </div>;
}
