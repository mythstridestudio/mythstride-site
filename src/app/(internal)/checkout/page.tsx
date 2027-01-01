import { Suspense } from "react";
import CheckoutContent from "./checkout-content";

export default function CheckoutPage() {
  return <Suspense fallback={<main className="min-h-screen bg-void p-8 text-text-secondary">Carregando checkout...</main>}>
    <CheckoutContent />
  </Suspense>;
}
