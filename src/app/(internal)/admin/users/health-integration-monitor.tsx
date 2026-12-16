"use client";

import { useEffect, useState } from "react";
import { describeIneligibility, getAdminHealthMonitor, type AdminHealthMonitor } from "@/lib/api/admin-players";

const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000;

export default function HealthIntegrationMonitor({ token }: { token: string }) {
  const [days, setDays] = useState(30);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<AdminHealthMonitor | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let stopped = false;
    let timer: number;
    async function load() {
      setLoading(true);
      try {
        const result = await getAdminHealthMonitor(token, days);
        if (!stopped) { setData(result); setError(false); }
      } catch {
        if (!stopped) { setData(null); setError(true); }
      } finally {
        if (!stopped) {
          setLoading(false);
          timer = window.setTimeout(() => void load(), REFRESH_INTERVAL_MS);
        }
      }
    }
    timer = window.setTimeout(() => void load(), 0);
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [token, days, revision]);

  return (
    <section className="app-panel rpg-card rounded-xl p-5 sm:p-6" aria-labelledby="health-monitor-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="health-monitor-title" className="font-display text-xl text-gold-bright">Central de integrações de saúde</h2>
          <p className="text-sm text-text-secondary">Detecta atividades bloqueadas, origens desconhecidas e jogadores afetados. Consulta ao abrir o painel, mudar o período ou clicar em Atualizar. Atualização automática a cada 6 horas enquanto estiver aberto.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Período da central" className="myth-input" value={days} onChange={(e) => { setData(null); setDays(Number(e.target.value)); }}>
            {[7, 30, 90].map((n) => <option key={n} value={n}>{n} dias</option>)}
          </select>
          <button className="button button--secondary" type="button" disabled={loading} onClick={() => setRevision((n) => n + 1)}>Atualizar</button>
        </div>
      </div>
      {loading && !data && <p role="status" className="mt-4 text-sm text-text-secondary">Consultando integrações...</p>}
      {error && <p role="alert" className="mt-4 text-sm text-fiery-orange">Não foi possível consultar a central. Confira a sessão e a versão da API.</p>}
      {data && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Atividades bloqueadas", data.totalBlocked],
              ["Jogadores afetados", data.impactedPlayers],
              ["Origem não autorizada", data.unknownActivities],
              ["Origem não autorizada · 24h", data.unknownLast24Hours],
            ].map(([label, value]) => (
              <div key={label} className="rpg-inset rounded-lg border border-gold-dim/25 p-3">
                <p className="text-xs text-text-secondary">{label}</p>
                <p className="mt-1 font-display text-2xl text-gold-bright">{value}</p>
              </div>
            ))}
          </div>
          {data.unknownLast24Hours > 0 && <p role="status" className="rounded border border-fiery-orange/40 bg-fiery-orange/10 p-3 text-sm text-fiery-orange">Atenção: {data.unknownLast24Hours} atividades foram bloqueadas por origem não autorizada nas últimas 24 horas. Revise os identificadores antes de liberar qualquer recompensa.</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-text-muted"><tr>{["Origem / plataforma", "Motivo", "Atividades", "Jogadores", "Último registro", "Política atual"].map((label) => <th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
              <tbody>
                {data.sources.map((source) => (
                  <tr key={JSON.stringify([source.platform, source.sourceApp, source.reason])} className="border-t border-gold-dim/20">
                    <td className="p-2"><span className="block break-all text-gold-bright">{source.sourceApp ?? "Não identificada"}</span><span className="text-xs text-text-muted">{source.platform ?? "—"}</span></td>
                    <td className="p-2">{describeIneligibility(source.reason) ?? "Sem motivo registrado"}</td>
                    <td className="p-2">{source.activities}</td>
                    <td className="p-2">{source.players}</td>
                    <td className="p-2 whitespace-nowrap">{new Date(source.lastSeenUtc).toLocaleString("pt-BR")}</td>
                    <td className="p-2">{source.needsSourceReview ? "Revisar fonte" : source.currentPolicyAllowsProgression ? "Fonte autorizada; verificar elegibilidade" : "Bloqueada pela política"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.sources.length === 0 && <p className="text-sm text-text-secondary">Nenhum bloqueio registrado no período consultado.</p>}
          {data.truncated && <p className="text-xs text-text-secondary">Exibindo até 100 de {data.totalGroups} grupos. Reduza o período para detalhar.</p>}
          <p className="text-xs text-text-muted">Política {data.policyVersion} · Consulta em {new Date(data.generatedAtUtc).toLocaleString("pt-BR")}. A origem autorizada não garante XP: consentimento, antifraude e duplicidade ainda são validados.</p>
        </div>
      )}
    </section>
  );
}
