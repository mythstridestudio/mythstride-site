"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api/client";
import { certificateImageUrl, certificatePdfUrl, verifyCertificate, type Certificate } from "@/lib/api/certificates";

export default function CertificatesPage() {
  const [code, setCode] = useState("");
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);

  async function verify(value: string) {
    const request = ++sequence.current;
    const normalized = value.trim().toLowerCase();
    setCertificate(null);
    setError("");
    if (!/^[a-f0-9]{32}$/.test(normalized)) { setError("Informe um código de autenticidade válido."); return; }
    setBusy(true);
    try {
      const result = await verifyCertificate(normalized);
      if (request === sequence.current) setCertificate(result);
    } catch (caught) {
      if (request === sequence.current) setError(caught instanceof ApiError && caught.status === 404
        ? "Certificado não encontrado. Confira o código."
        : "Não foi possível consultar a autenticidade agora. Tente novamente.");
    } finally { if (request === sequence.current) setBusy(false); }
  }

  useEffect(() => {
    const readLocation = () => {
      const initial = new URLSearchParams(window.location.search).get("code");
      if (initial) { setCode(initial); void verify(initial); }
    };
    const timer = window.setTimeout(readLocation, 0);
    window.addEventListener("popstate", readLocation);
    return () => { window.clearTimeout(timer); window.removeEventListener("popstate", readLocation); };
  }, []);

  function submit(event: FormEvent) { event.preventDefault(); void verify(code); }

  return <main className="mx-auto min-h-screen max-w-3xl px-5 py-24 text-text-primary">
    <p className="text-sm uppercase tracking-[0.2em] text-gold">MythStride</p>
    <h1 className="mt-4 font-display text-4xl text-gold-bright">Validar certificado</h1>
    <p className="mt-4 text-text-secondary">Uma conquista real. Consulte sua autenticidade pelo código do certificado.</p>
    <form onSubmit={submit} className="mt-8 grid gap-3">
      <label htmlFor="certificate-code">Código de autenticidade</label>
      <input id="certificate-code" value={code} onChange={event => { sequence.current++; setBusy(false); setCode(event.target.value); setCertificate(null); }}
        autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={32} required
        className="min-w-0 rounded border border-gold-dim bg-void p-3 font-mono text-text-primary" />
      <button disabled={busy} className="button button--primary" type="submit">{busy ? "Consultando..." : "Verificar autenticidade"}</button>
    </form>
    {error && <p className="mt-6 text-hp-red" role="alert">{error}</p>}
    {certificate && <section aria-live="polite" className="rpg-inset mt-8 rounded-xl border border-gold-dim/40 p-6">
      <h2 className={`font-display text-2xl ${certificate.state === "issued" ? "text-emerald" : "text-hp-red"}`}>
        {certificate.state === "issued" ? "Certificado autêntico e válido" : "Certificado revogado — sem validade"}
      </h2>
      <dl className="mt-6 grid gap-4">
        <div><dt className="text-text-muted">Atleta</dt><dd className="break-words text-xl">{certificate.athleteName}</dd></div>
        <div><dt className="text-text-muted">Evento</dt><dd>{certificate.eventName}</dd></div>
        <div><dt className="text-text-muted">Distância exigida / concluída</dt><dd>{certificate.requiredKm?.toLocaleString("pt-BR")} / {certificate.completedKm?.toLocaleString("pt-BR")} km</dd></div>
        <div><dt className="text-text-muted">Conclusão</dt><dd>{certificate.completedAtUtc ? new Date(certificate.completedAtUtc).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "—"} (UTC)</dd></div>
        <div><dt className="text-text-muted">Código</dt><dd className="break-all font-mono text-sm">{certificate.code}</dd></div>
      </dl>
      {certificate.state === "issued" && certificate.code && <div className="mt-6 flex flex-wrap gap-3">
        <a className="button button--secondary" href={certificatePdfUrl(certificate.code)} target="_blank" rel="noreferrer">Visualizar certificado</a>
        <a className="button button--primary" href={certificatePdfUrl(certificate.code, true)}>Baixar PDF</a>
        <a className="button button--secondary" href={certificateImageUrl(certificate.code)}>Baixar imagem para Instagram</a>
      </div>}
    </section>}
  </main>;
}
