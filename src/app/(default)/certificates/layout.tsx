import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Validar certificado | MythStride",
  description: "Verifique a autenticidade de um certificado de conclusão MythStride.",
  robots: { index: false, follow: false, noarchive: true },
  alternates: { canonical: "/certificates/", languages: {} },
};

export default function CertificateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
