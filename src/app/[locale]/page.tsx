import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModernHomePage } from "@/components/site/ModernHomePage";
import { getLocalizedText, isPublicLocale } from "@/lib/locales";
import { createLocalizedMetadata } from "@/lib/metadata";

type LocalizedPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: LocalizedPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isPublicLocale(locale)) return {};

  return createLocalizedMetadata({
    locale,
    path: "/",
    title: getLocalizedText(locale, {
      "pt-BR": "MythStride | Aplicativo de corrida com RPG",
      en: "MythStride | Gamified running app and RPG",
      es: "MythStride | App para correr con RPG",
    }),
    description: getLocalizedText(locale, {
      "pt-BR":
        "Aplicativo de corrida para Android e iOS. Registre corridas reais, evolua seu personagem, enfrente chefes e participe de desafios virtuais no MythStride.",
      en: "A gamified running app for iOS and Android. Track real runs, level up your RPG character, face bosses and join virtual running challenges.",
      es: "App para correr en Android e iOS. Registra carreras reales, mejora tu personaje de RPG, lucha contra jefes y participa en desafíos virtuales.",
    }),
  });
}

export default async function LocalizedHomePage({
  params,
}: LocalizedPageProps) {
  const { locale } = await params;

  if (!isPublicLocale(locale)) {
    notFound();
  }

  return <ModernHomePage locale={locale} />;
}
