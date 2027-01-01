import type { ReactNode } from "react";
import Link from "next/link";
import { ContentSections, LegalPageShell } from "@/components/site/LegalPageShell";
import { LocalizedFooter } from "@/components/site/LocalizedFooter";
import { LocalizedNavigation } from "@/components/site/LocalizedNavigation";
import { PageHero } from "@/components/site/PageHero";
import {
  getPageContent,
  type PageSlug,
} from "@/content/pages";
import { siteCopy } from "@/content/site";
import { serializeStructuredData } from "@/lib/structured-data";
import { getLocalizedText, localePath, type PublicLocale } from "@/lib/locales";
import CommerceOffers from "@/components/site/CommerceOffers";

type LocalizedContentPageProps = {
  locale: PublicLocale;
  slug: PageSlug;
  children?: ReactNode;
};

export function LocalizedContentPage({
  locale,
  slug,
  children,
}: LocalizedContentPageProps) {
  const content = getPageContent(slug, locale);
  const copy = siteCopy[locale];

  return (
    <>
      {slug === "faq" ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeStructuredData({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              inLanguage: locale,
              mainEntity: content.sections.map((section) => ({
                "@type": "Question",
                name: section.title,
                acceptedAnswer: { "@type": "Answer", text: section.paragraphs.join(" ") },
              })),
            }),
          }}
        />
      ) : null}
      <a className="skip-link" href="#main-content">
        {copy.skip}
      </a>
      <LocalizedNavigation locale={locale} />
      <main id="main-content">
        <PageHero
          compact
          eyebrow={content.eyebrow}
          title={content.title}
          body={content.summary}
          primary={
            {
              href: `${localePath(locale)}#join`,
              label: copy.nav.join,
            }
          }
          secondary={{
            href: localePath(locale),
            label: getLocalizedText(locale, {
              "pt-BR": "Voltar ao início",
              en: "Back to home",
              es: "Volver al inicio",
            }),
          }}
        />
        <div className="content-page-wrap">
          {children ? (
            <LegalPageShell content={content}>{children}</LegalPageShell>
          ) : (
            <div className="site-container">
              <ContentSections sections={content.sections} />
              {slug === "events" ? <CommerceOffers locale={locale} /> : null}
              {slug === "support" ? <SupportLinks locale={locale} /> : null}
              {slug === "privacy" ? <PrivacyControlLink locale={locale} /> : null}
            </div>
          )}
        </div>
      </main>
      <LocalizedFooter locale={locale} />
    </>
  );
}

function PrivacyControlLink({ locale }: { locale: PublicLocale }) {
  return (
    <div className="support-links">
      <Link className="text-link" href={localePath(locale, "/delete-account")} prefetch={false}>
        {getLocalizedText(locale, { "pt-BR": "Solicitar exclusão da conta", en: "Request account deletion", es: "Solicitar la eliminación de la cuenta" })}
      </Link>
    </div>
  );
}

function SupportLinks({ locale }: { locale: PublicLocale }) {
  const links = [
    ["/privacy", getLocalizedText(locale, { "pt-BR": "Política de Privacidade", en: "Privacy Policy", es: "Política de Privacidad" })],
    ["/terms", getLocalizedText(locale, { "pt-BR": "Termos de Uso", en: "Terms of Use", es: "Términos de Uso" })],
    ["/delete-account", getLocalizedText(locale, { "pt-BR": "Excluir minha conta", en: "Delete my account", es: "Eliminar mi cuenta" })],
    ["/third-party-services", getLocalizedText(locale, { "pt-BR": "Serviços e integrações", en: "Services and integrations", es: "Servicios e integraciones" })],
    ["/community-guidelines", getLocalizedText(locale, { "pt-BR": "Diretrizes da Comunidade", en: "Community Guidelines", es: "Directrices de la Comunidad" })],
  ];

  return (
    <nav className="support-links" aria-label={getLocalizedText(locale, { "pt-BR": "Links de suporte", en: "Support links", es: "Enlaces de soporte" })}>
      {links.map(([href, label]) => <Link className="text-link" href={localePath(locale, href)} key={href} prefetch={false}>{label}</Link>)}
    </nav>
  );
}
