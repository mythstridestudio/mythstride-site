import {
  getLocalizedText,
  localePath,
  publicLocales,
  type PublicLocale,
} from "@/lib/locales";
import { siteUrl } from "@/lib/metadata";

type FaqEntry = { question: string; answer: string };

export function getHomeStructuredData(
  locale: PublicLocale,
  faqs: readonly FaqEntry[] = [],
) {
  const localizedUrl = new URL(localePath(locale), siteUrl).toString();
  const description = getLocalizedText(locale, {
    "pt-BR": "RPG de corrida para iOS e Android que transforma corridas reais elegíveis em missões, batalhas e progresso.",
    en: "Running RPG for iOS and Android that turns eligible real-world runs into quests, battles and progression.",
    es: "RPG de carrera para iOS y Android que convierte carreras reales elegibles en misiones, batallas y progreso.",
  });

  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "MythStride Studio",
      url: siteUrl,
      logo: `${siteUrl}/images/optimized/app-icon.webp`,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "MythStride",
      inLanguage: publicLocales,
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "MythStride",
      url: localizedUrl,
      description,
      applicationCategory: "GameApplication",
      operatingSystem: ["Android", "iOS"],
      downloadUrl: [
        "https://play.google.com/store/apps/details?id=com.playmythstride.mythstride",
        "https://apps.apple.com/app/id6823412625",
      ],
      inLanguage: locale,
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    // Only emitted when the page actually renders these questions, so the
    // markup can never describe an answer a reader cannot find.
    ...(faqs.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            inLanguage: locale,
            mainEntity: faqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: { "@type": "Answer", text: faq.answer },
            })),
          },
        ]
      : []),
  ];
}

export function serializeStructuredData(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
