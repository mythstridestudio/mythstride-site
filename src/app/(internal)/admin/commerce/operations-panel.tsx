"use client";

import { useCallback, useState } from "react";
import { Field } from "@/components/commerce/ui";
import { adminCommerce, type FulfillmentRow } from "@/lib/api/commerce-admin";
import { dateTime } from "@/lib/commerce/format";
import { Message, Panel, deliveryLabels, label, reasonText, useAction, useLoad } from "./shared";

const next: Record<string, (pickup: boolean) => "Preparing" | "ReadyToShip" | "Shipped" | "Delivered"> = {
  Pending: () => "Preparing",
  Preparing: () => "ReadyToShip",
  ReadyToShip: (pickup) => (pickup ? "Delivered" : "Shipped"),
  Shipped: () => "Delivered",
  Returned: () => "Preparing",
};

export function FulfillmentPanel({ token }: { token: string }) {
  const queue = useLoad(useCallback(() => adminCommerce.fulfillment(token), [token]));
  const action = useAction();

  return <div className="grid gap-5">
    <Message text={queue.error ?? action.message} />
    <Panel title="Fila de separação e envio">
      {queue.data?.length === 0 && <p className="text-sm">Nada aguardando envio.</p>}
      <ul className="grid gap-3">{queue.data?.map((row) => <ShipmentRow key={`${row.orderId}-${row.status}`} row={row}
        busy={action.busy} onMove={(extra) => void action.run(
          () => adminCommerce.updateShipment(token, row.orderId, next[row.status](row.pickup), extra),
          "Etapa registrada.").then(() => queue.reload())} />)}</ul>
    </Panel>
  </div>;
}

function ShipmentRow({ row, busy, onMove }: {
  row: FulfillmentRow;
  busy: boolean;
  onMove: (extra: { carrier?: string; trackingCode?: string }) => void;
}) {
  const [carrier, setCarrier] = useState(row.carrier ?? "");
  const [tracking, setTracking] = useState(row.trackingCode ?? "");
  const target = next[row.status]?.(row.pickup);

  return <li className="grid min-w-0 gap-3 rounded-xl border border-gold-dim/45 p-4 text-sm">
    <p className="font-display text-gold-bright">{row.participantName ?? "Sem nome"}{row.pickup ? " · retirada" : ""}</p>
    <p className="break-all text-text-muted">Pedido {row.orderId} · pago em {dateTime(row.confirmedAtUtc)} · {label(deliveryLabels, row.status)}</p>
    {row.blocker ? <p className="text-hp-red">Bloqueado: {reasonText(row.blocker)}</p> : target && <>
      {target === "Shipped" && <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Transportadora" maxLength={80} value={carrier} onChange={(e) => setCarrier(e.target.value)} />
        <Field label="Código de rastreio" maxLength={80} value={tracking} onChange={(e) => setTracking(e.target.value)} />
      </div>}
      <button type="button" className="button button--secondary" disabled={busy}
        onClick={() => onMove({ carrier: carrier || undefined, trackingCode: tracking || undefined })}>
        Marcar como {label(deliveryLabels, target).toLowerCase()}
      </button>
    </>}
  </li>;
}

export function ReviewsPanel({ token }: { token: string }) {
  const [resolved, setResolved] = useState(false);
  const reviews = useLoad(useCallback(() => adminCommerce.reviews(token, resolved), [token, resolved]));
  const action = useAction();
  const [text, setText] = useState<Record<string, string>>({});
  const [otp, setOtp] = useState("");

  return <div className="grid gap-5">
    <Message text={reviews.error ?? action.message} />
    <Panel title="Revisão manual">
      <p className="text-xs text-text-muted">Encerrar registra a decisão. Não move dinheiro nem aprova pagamento: reembolse antes, se for o caso.</p>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={resolved} onChange={(e) => setResolved(e.target.checked)} /> Mostrar encerradas
      </label>
      {reviews.data?.length === 0 && <p className="text-sm">Nenhuma revisão.</p>}
      <ul className="grid gap-3">{reviews.data?.map((review) => <li key={review.id}
        className="grid min-w-0 gap-3 rounded-xl border border-gold-dim/45 p-4 text-sm">
        <p className="font-display text-gold-bright">{review.reason}</p>
        <p className="break-all text-text-muted">{dateTime(review.createdAtUtc)} · pedido {review.orderId ?? "—"} · pagamento {review.providerPaymentId ?? "—"}</p>
        {review.resolvedAtUtc ? <p>Encerrada em {dateTime(review.resolvedAtUtc)}: {review.resolution}</p> : <form
          className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end" onSubmit={(event) => {
            event.preventDefault();
            void action.run(() => adminCommerce.resolveReview(token, review.id, text[review.id] ?? "", otp),
              "Revisão encerrada.").then(() => { setOtp(""); reviews.reload(); });
          }}>
          <Field label="Decisão tomada" required minLength={10} maxLength={300} value={text[review.id] ?? ""}
            onChange={(e) => setText({ ...text, [review.id]: e.target.value })} />
          <Field label="Autenticador" inputMode="numeric" maxLength={6} required value={otp}
            onChange={(e) => setOtp(e.target.value)} />
          <button className="button button--secondary" disabled={action.busy}>Encerrar</button>
        </form>}
      </li>)}</ul>
    </Panel>
  </div>;
}
