"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthenticatedTopbar from "@/components/AuthenticatedTopbar";
import { useAuth } from "@/contexts/AuthContext";
import { listMyCommerceOrders, type CommerceOrder } from "@/lib/api/commerce";

export default function MyRegistrationsPage() {
  const { token, status } = useAuth();
  const [orders, setOrders] = useState<CommerceOrder[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let active = true;
    listMyCommerceOrders(token).then((data) => { if (active) setOrders(data); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  return <main className="min-h-screen bg-void text-text-primary">
    <AuthenticatedTopbar />
    <div className="mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6">
      <h1 className="font-display text-3xl text-gold-bright">Minhas inscrições</h1>
      <p className="mt-3 text-sm text-text-secondary">Pedidos e pagamentos confirmados pela sua conta MythStride.</p>
      {status === "unauthenticated" && <Link href="/login/" className="mt-6 inline-block text-gold-bright underline">Entrar</Link>}
      {loading && token && <p className="mt-6" role="status">Carregando pedidos...</p>}
      {error && <p className="mt-6 text-hp-red" role="alert">Não foi possível consultar seus pedidos.</p>}
      {!loading && !error && orders.length === 0 && <p className="mt-6">Nenhuma inscrição comercial encontrada.</p>}
      <ul className="mt-6 grid gap-4">
        {orders.map((order) => <li key={order.id} className="app-panel rounded-xl p-5">
          <p className="break-all text-xs text-text-muted">Pedido {order.id}</p>
          <p className="mt-2 font-display text-xl text-gold-bright">{order.status === "Confirmed" ? "Inscrição confirmada" : "Pedido " + order.status}</p>
          <p className="mt-2 text-sm text-text-secondary">{new Intl.NumberFormat("pt-BR", { style: "currency", currency: order.currency }).format(order.priceMinor / 100)}</p>
        </li>)}
      </ul>
    </div>
  </main>;
}
