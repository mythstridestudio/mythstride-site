"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getCommerceConfig, listCommerceOffers, offerCopy, type CommerceOffer } from "@/lib/api/commerce";
import { getLocalizedText, type PublicLocale } from "@/lib/locales";

export default function CommerceOffers({ locale }: { locale: PublicLocale }) {
  const [offers, setOffers] = useState<CommerceOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  // Selling is decided by the API, not by how the site was built.
  const [selling, setSelling] = useState(false);

  useEffect(() => {
    let active = true;
    listCommerceOffers().then((items) => {
      if (active) { setOffers(items); setError(false); }
    }).catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    getCommerceConfig().then((config) => { if (active) setSelling(config.checkoutEnabled); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const title = getLocalizedText(locale, {
    "pt-BR": "Inscrições MythStride", en: "MythStride registrations", es: "Inscripciones MythStride",
  });

  return (
    <section aria-labelledby="commerce-title" className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6">
      <div className="border-b border-gold-dim/40 pb-5">
        <p className="text-xs uppercase tracking-[.22em] text-fiery-orange">MythStride · Eventos</p>
        <h2 id="commerce-title" className="mt-2 font-display text-3xl text-gold-bright">{title}</h2>
      </div>
      {loading && <p className="mt-6 text-text-secondary" role="status">{getLocalizedText(locale, {
        "pt-BR": "Buscando inscrições disponíveis...", en: "Loading available registrations...", es: "Cargando inscripciones disponibles...",
      })}</p>}
      {error && <p className="mt-6 text-text-secondary" role="alert">{getLocalizedText(locale, {
        "pt-BR": "Não foi possível carregar as inscrições agora.", en: "Registrations are unavailable right now.", es: "No se pueden cargar las inscripciones ahora.",
      })}</p>}
      {!loading && !error && offers.length === 0 && <p className="mt-6 text-text-secondary">{getLocalizedText(locale, {
        "pt-BR": "Nenhuma inscrição aberta no momento.", en: "No registrations are open right now.", es: "No hay inscripciones abiertas ahora.",
      })}</p>}
      <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {offers.map((offer) => {
          const copy = offerCopy(offer, locale);
          const available = offer.available > 0;
          const canCheckout = available && selling;
          const price = new Intl.NumberFormat(locale, { style: "currency", currency: offer.currency })
            .format(offer.priceMinor / 100);
          return (
            <article key={offer.id} className="app-panel flex flex-col rounded-2xl border border-gold-dim/45 p-6">
              <p className="text-xs uppercase tracking-[.2em] text-emerald">{offer.modality}</p>
              <h3 className="mt-3 font-display text-2xl text-gold-bright">{copy.name}</h3>
              <p className="mt-3 flex-1 text-sm leading-7 text-text-secondary">{copy.shortDescription}</p>
              <div className="mt-6 flex items-center justify-between border-t border-gold-dim/40 pt-4">
                <span className="font-display text-xl text-gold-bright">{price}</span>
                <span className="text-xs text-text-muted">{offer.available} {getLocalizedText(locale, {
                  "pt-BR": "vagas", en: "places", es: "plazas",
                })}</span>
              </div>
              {canCheckout ? (
                <Link className="button button--primary mt-5 text-center" href={`/checkout/?offer=${encodeURIComponent(offer.slug)}&locale=${locale}`}>
                  {getLocalizedText(locale, { "pt-BR": "Inscrever-se", en: "Register", es: "Inscribirse" })}
                </Link>
              ) : (
                <p className="mt-5 rounded-lg border border-gold-dim/35 px-4 py-3 text-center text-sm text-text-secondary">
                  {available ? getLocalizedText(locale, {
                    "pt-BR": "Inscrição em preparação", en: "Registration coming soon", es: "Inscripción en preparación",
                  }) : getLocalizedText(locale, {
                    "pt-BR": "Vagas esgotadas", en: "Sold out", es: "Plazas agotadas",
                  })}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
