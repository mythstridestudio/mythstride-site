"use client";

import { useCallback, useState } from "react";
import { Field } from "@/components/commerce/ui";
import { adminCommerce } from "@/lib/api/commerce-admin";
import { elevationExpiresAt } from "@/lib/commerce/elevation";
import { dateTime } from "@/lib/commerce/format";
import { CouponsPanel, OffersPanel } from "./offers-panel";
import { FulfillmentPanel, ReviewsPanel } from "./operations-panel";
import OrdersPanel from "./orders-panel";
import OverviewPanel from "./overview-panel";
import { Message, useAction, useLoad } from "./shared";

const tabs = [
  ["overview", "Resumo", OverviewPanel],
  ["orders", "Pedidos", OrdersPanel],
  ["fulfillment", "Expedição", FulfillmentPanel],
  ["reviews", "Revisões", ReviewsPanel],
  ["offers", "Ofertas", OffersPanel],
  ["coupons", "Cupons", CouponsPanel],
] as const;

export default function CommerceAdminContent({ token }: { token: string }) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("overview");
  const Current = tabs.find(([key]) => key === tab)![2];

  return <div className="grid min-w-0 gap-6">
    <header className="border-b border-gold-dim/35 pb-5">
      <p className="text-xs uppercase tracking-[.2em] text-fiery-orange">MythStride · Comércio</p>
      <h1 className="mt-2 font-display text-3xl text-gold-bright">Commerce</h1>
      <p className="mt-2 text-sm text-text-secondary">Ofertas, pedidos e entregas. O pagamento só é aprovado pelo provedor.</p>
    </header>
    <Unlock token={token} />
    <nav className="flex flex-wrap gap-2" aria-label="Seções do comércio">
      {tabs.map(([key, title]) => <button key={key} type="button" aria-current={tab === key ? "page" : undefined}
        onClick={() => setTab(key)}
        className={`min-h-11 rounded-xl border px-4 text-sm ${tab === key
          ? "border-gold-bright text-gold-bright" : "border-gold-dim/45 text-text-secondary"}`}>{title}</button>)}
    </nav>
    <Current token={token} />
  </div>;
}

/** Personal data, exports, shipping, prices and coupons ask for the second factor first. */
function Unlock({ token }: { token: string }) {
  const status = useLoad(useCallback(() => adminCommerce.status(token), [token]));
  const action = useAction();
  const [otp, setOtp] = useState("");
  const [until, setUntil] = useState(elevationExpiresAt);

  if (!status.data?.backOffice) return null;

  return <form className="grid gap-3 sm:flex sm:flex-wrap sm:items-end" onSubmit={(event) => {
    event.preventDefault();
    void action.run(() => adminCommerce.elevate(token, otp), "Ações sensíveis liberadas.").then(() => {
      setOtp(""); setUntil(elevationExpiresAt());
    });
  }}>
    <Field label="Código do autenticador" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required
      value={otp} onChange={(e) => setOtp(e.target.value)} />
    <button className="button button--secondary" disabled={action.busy}>Liberar ações sensíveis</button>
    {until && <p className="text-sm text-emerald">Liberadas até {dateTime(new Date(until).toISOString())}.</p>}
    <Message text={action.message} />
  </form>;
}
