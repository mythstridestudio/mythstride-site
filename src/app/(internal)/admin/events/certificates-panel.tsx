"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api/client";
import { adminCertificatePdf, type Certificate } from "@/lib/api/certificates";

interface Settings { enabled: boolean; hasBackground: boolean; storageConfigured: boolean }
interface Row { playerId: string; code: string; version: number; athleteName: string; issuedAtUtc: string; revokedAtUtc?: string; revocationReason?: string; current: boolean }
interface Page { items: Row[]; page: number; total: number }

export default function CertificatesPanel({ token, eventId }: { token: string; eventId: string }) {
  const base = `/api/admin/events/${eventId}/certificates`;
  const [settings, setSettings] = useState<Settings | null>(null);
  const [rows, setRows] = useState<Page>({ items: [], page: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [playerId, setPlayerId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([apiFetch<Settings>(`${base}/settings`, { accessToken: token }), apiFetch<Page>(`${base}?page=${page}`, { accessToken: token })])
      .then(([nextSettings, nextRows]) => { if (active) { setSettings(nextSettings); setRows(nextRows); } })
      .catch(() => { if (active) setMessage("Não foi possível carregar os certificados. Reabra este evento para tentar novamente."); });
    return () => { active = false; };
  }, [base, token, page]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function action(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setMessage("");
    try { await work(); }
    catch { setMessage("Não foi possível concluir a operação. Verifique os dados e tente novamente."); }
    finally { setBusy(false); }
  }

  async function refresh() { setRows(await apiFetch<Page>(`${base}?page=${page}`, { accessToken: token })); }
  async function mutate(row: Row, operation: "revoke" | "reissue") {
    if (!reason.trim()) { setMessage("Informe o motivo da revogação ou reemissão."); return; }
    await action(async () => {
      const result = await apiFetch<Certificate | null>(`${base}/${row.playerId}/${operation}`, {
        accessToken: token, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: row.code, reason }),
      });
      setMessage(operation === "revoke" ? "Certificado revogado." : result?.state === "issued" ? "Certificado reemitido. O código anterior perdeu a validade." : "Não foi possível reemitir: confira conclusão, nome e emissão habilitada.");
      await refresh();
    });
  }

  return <section className="rpg-inset mt-6 grid gap-4 rounded-xl border border-gold-dim/30 p-5" aria-label="Certificados do evento">
    <h2 className="font-display text-2xl text-gold-bright">Certificados de conclusão</h2>
    <p className="text-sm text-text-secondary">O backend emite somente para atletas com conclusão validada e nome informado. Alterar a arte afeta apenas novas emissões.</p>
    {settings && !settings.storageConfigured && <p role="status" className="text-sm text-gold">Configure o armazenamento externo privado na API antes de habilitar a emissão. PDFs e imagens não serão salvos no servidor.</p>}
    <label className="flex items-center gap-3">
      <input type="checkbox" checked={settings?.enabled ?? false} disabled={!settings || busy || (!settings.storageConfigured && !settings.enabled)} onChange={event => {
        const enabled = event.target.checked;
        void action(async () => {
          setSettings(await apiFetch<Settings>(`${base}/settings`, { accessToken: token, method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled }) }));
          setMessage(enabled ? "Emissão habilitada. Conclusões elegíveis serão processadas automaticamente." : "Novas emissões desabilitadas. Certificados já emitidos permanecem válidos.");
        });
      }} /> Habilitar emissão automática
    </label>
    <label className="grid gap-2 text-sm">Arte de fundo personalizada — A4 horizontal
      <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy || !settings} onChange={event => {
        const file = event.target.files?.[0]; event.target.value = "";
        if (!file) return;
        if (!file.size || file.size > 5 * 1024 * 1024) { setMessage("Escolha uma imagem de até 5 MB."); return; }
        void action(async () => {
          const body = new FormData(); body.append("file", file);
          setSettings(await apiFetch<Settings>(`${base}/background`, { accessToken: token, method: "POST", body }));
          setPreview(null); setMessage("Arte salva. Abra a prévia para conferir o certificado.");
        });
      }} />
    </label>
    <p className="text-xs text-text-muted">{settings?.hasBackground ? "Arte personalizada cadastrada." : "Usando o modelo padrão MythStride."} Reserve o centro para nome e dados; o QR Code ocupa o canto inferior direito.</p>
    <button type="button" className="button button--secondary" disabled={busy} onClick={() => void action(async () => {
      const blob = await adminCertificatePdf(`${base}/preview`, token);
      setPreview(URL.createObjectURL(blob));
    })}>Visualizar prévia do PDF</button>
    {preview && <div className="grid gap-2"><iframe title="Prévia do certificado — sem validade" src={preview} className="h-96 w-full rounded border border-gold-dim" /><a href={preview} download="previa-certificado.pdf" className="text-gold underline">Baixar prévia</a></div>}
    <label className="grid gap-2">ID do jogador para emissão manual
      <input value={playerId} onChange={event => setPlayerId(event.target.value)} placeholder="ID do jogador" className="rounded border border-gold-dim bg-void p-3" />
    </label>
    <button type="button" className="button button--primary" disabled={busy || !/^[a-f0-9-]{36}$/i.test(playerId)} onClick={() => void action(async () => {
      const result = await apiFetch<Certificate>(`${base}/${encodeURIComponent(playerId)}/issue`, { accessToken: token, method: "POST" });
      setMessage(result.state === "issued" ? "Certificado disponível." : result.state === "name_required" ? "O atleta precisa informar seu nome no perfil." : "Emissão indisponível: verifique a conclusão do evento, habilitação ou revogação anterior.");
      await refresh();
    })}>Emitir certificado</button>
    <label className="grid gap-2">Motivo para revogar ou reemitir
      <input value={reason} maxLength={300} onChange={event => setReason(event.target.value)} className="rounded border border-gold-dim bg-void p-3" />
    </label>
    <p role="status" className="text-sm text-gold-bright">{message}</p>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><caption className="mb-3 text-left">Emissões e histórico ({rows.total})</caption>
      <thead><tr><th className="p-2">Atleta</th><th className="p-2">Código / versão</th><th className="p-2">Situação</th><th className="p-2">Ações</th></tr></thead>
      <tbody>{rows.items.map(row => <tr key={row.code} className="border-t border-gold-dim/25">
        <td className="p-2">{row.athleteName}</td><td className="p-2"><code className="break-all">{row.code}</code><br />v{row.version}</td>
        <td className="p-2">{row.revokedAtUtc ? "Revogado" : row.current ? "Emitido" : "Substituído"}{row.revocationReason && <p>{row.revocationReason}</p>}</td>
        <td className="p-2">{row.current && <div className="flex flex-wrap gap-2">
          {!row.revokedAtUtc && <button type="button" className="button button--secondary" disabled={busy} onClick={() => void mutate(row, "revoke")}>Revogar</button>}
          <button type="button" className="button button--secondary" disabled={busy} onClick={() => void mutate(row, "reissue")}>Reemitir</button>
        </div>}</td></tr>)}</tbody></table>
      {!rows.items.length && <p className="py-4 text-text-muted">Nenhum certificado emitido.</p>}
    </div>
    <div className="flex gap-3"><button type="button" className="button button--secondary" disabled={busy || page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
      <span>Página {page}</span><button type="button" className="button button--secondary" disabled={busy || page * 50 >= rows.total} onClick={() => setPage(page + 1)}>Próxima</button></div>
  </section>;
}
