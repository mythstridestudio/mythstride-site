"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthenticatedTopbar from "@/components/AuthenticatedTopbar";
import OrderPanel from "@/components/commerce/OrderPanel";
import { Notice } from "@/components/commerce/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { getCommerceConfig, listMyOrders, type CommerceOrder, type PaymentMethod } from "@/lib/api/commerce";
import { commerceCopy } from "@/lib/commerce/copy";

export default function MyRegistrationsPage() {
  const { token, status } = useAuth();
  const { lang } = useLanguage();
  const locale = lang.startsWith("en") ? "en" : lang.startsWith("es") ? "es" : "pt-BR";
  const copy = commerceCopy[locale];
  const [orders, setOrders] = useState<CommerceOrder[] | null>(null);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    getCommerceConfig().then((config) => { if (active) setMethods(config.paymentMethods); }).catch(() => {});
    listMyOrders(token).then((data) => { if (active) setOrders(data); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [token]);

  return <main className="min-h-screen bg-void text-text-primary">
    <AuthenticatedTopbar />
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-28 sm:px-6">
      <h1 className="font-display text-3xl text-gold-bright">{copy.myTitle}</h1>
      <p className="mt-3 text-sm text-text-secondary">{copy.myIntro}</p>
      <div className="mt-6 grid gap-5">
        {status === "unauthenticated" && <Link href="/login/" className="text-gold-bright underline">{copy.signIn}</Link>}
        {token && !orders && !error && <p role="status">{copy.loading}</p>}
        {error && <Notice tone="error">{copy.myError}</Notice>}
        {orders?.length === 0 && <p>{copy.myEmpty}</p>}
        {token && orders?.map((order) => <OrderPanel key={order.id} copy={copy} locale={locale} token={token}
          initial={order} methods={methods} />)}
      </div>
    </div>
  </main>;
}
