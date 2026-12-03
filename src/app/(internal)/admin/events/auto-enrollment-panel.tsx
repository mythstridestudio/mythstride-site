"use client";

import { useEffect, useRef, useState } from "react";
import {
  configureEventAutoEnrollment,
  getEventAutoEnrollment,
  type EventAutoEnrollmentSettings,
} from "@/lib/api/event-auto-enrollment";
import { ApiError } from "@/lib/api/client";

function failure(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) return "A sessão expirou ou esta conta não é administradora.";
    if (error.status === 404) return "Recurso indisponível. Verifique se a API de inscrição automática já foi instalada.";
    if (error.status === 409) return "A API bloqueou a alteração. Confira o status, o prazo e as restrições do evento.";
    if (error.status === 429) return "Aguarde um pouco antes de tentar novamente.";
  }
  return "Não foi possível confirmar o estado atual. Atualize antes de tentar alterar novamente.";
}

export default function AutoEnrollmentPanel({ token, eventId, eventName }: {
  token: string;
  eventId: string;
  eventName: string;
}) {
  const [data, setData] = useState<EventAutoEnrollmentSettings | null>(null);
  const [busy, setBusy] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inFlight = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    let current = true;
    getEventAutoEnrollment(token, eventId)
      .then(result => { if (current) setData(result); })
      .catch(caught => { if (current) setError(failure(caught)); })
      .finally(() => { if (current) setBusy(false); });
    return () => { current = false; mounted.current = false; };
  }, [token, eventId]);

  async function refresh() {
    if (busy || inFlight.current) return;
    inFlight.current = true;
    setBusy(true); setError(""); setNotice(""); setConfirmed(false);
    try {
      const result = await getEventAutoEnrollment(token, eventId);
      if (mounted.current) setData(result);
    } catch (caught) {
      if (mounted.current) { setData(null); setError(failure(caught)); }
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  async function change() {
    if (busy || inFlight.current || !data) return;
    const enabled = !data.enabled;
    if (enabled && (!confirmed || !data.compatible)) return;
    if (!window.confirm(enabled
      ? `Ativar inscrição automática em "${eventName}"? Jogadores atuais e novos com e-mail confirmado e personagem serão inscritos durante o período do evento. Nenhuma medalha será entregue.`
      : `Desativar inscrição automática em "${eventName}"? As inscrições e o progresso existentes serão preservados.`)) return;
    inFlight.current = true;
    setBusy(true); setError(""); setNotice("");
    try {
      await configureEventAutoEnrollment(token, eventId, enabled, confirmed);
      const result = await getEventAutoEnrollment(token, eventId);
      if (mounted.current) {
        setData(result); setConfirmed(false);
        setNotice(result.enabled ? "Inscrição automática ativada. O processamento respeita o período do evento." : "Inscrição automática desativada. Inscrições e progresso preservados.");
      }
    } catch (caught) {
      if (mounted.current) { setData(null); setConfirmed(false); setError(failure(caught)); }
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return <section role="tabpanel" id="event-panel-auto-enrollment" aria-labelledby="event-tab-auto-enrollment" aria-busy={busy} className="rpg-inset mt-5 grid gap-4 rounded-xl border border-gold-dim/25 p-4 sm:p-6">
    <h3 className="font-display text-xl text-gold-bright">Inscrição automática</h3>
    <p className="text-sm text-text-secondary">Inclui jogadores atuais e novos com e-mail confirmado e personagem em {eventName}. Não entrega medalhas nem altera o progresso. Desativar preserva as inscrições existentes.</p>
    {busy && <p role="status" className="text-sm text-text-muted">Carregando...</p>}
    {data && <>
      <p className="text-sm text-gold-bright">Estado: {data.enabled ? "Ativada" : "Desativada"}</p>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div><dt className="text-xs text-text-muted">Participantes no evento</dt><dd className="font-display text-2xl text-gold-bright">{data.participants}</dd></div>
        <div><dt className="text-xs text-text-muted">Jogadores processados</dt><dd className="font-display text-2xl text-gold-bright">{data.processed}</dd></div>
      </dl>
      <p className="text-xs text-text-muted">Processados inclui jogadores que já participavam e quem saiu. Esse total não representa novas inscrições. Use Atualizar para consultar os números recentes.</p>
      {!data.openNow && <p className="text-sm text-text-secondary">O período não está aberto agora. O processamento aguarda uma janela válida.</p>}
      {!data.compatible && <p className="text-sm text-fiery-orange">Evento incompatível: confira equipe obrigatória, códigos ativos, lista oficial ou inscrição externa.</p>}
      {!data.enabled && <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={confirmed} disabled={busy || !data.compatible} onChange={event => setConfirmed(event.target.checked)} />
        Confirmo que este evento é gratuito, apenas virtual e não exige aceite adicional.
      </label>}
      <button type="button" className="button button--primary" disabled={busy || (!data.enabled && (!confirmed || !data.compatible))} onClick={() => void change()}>
        {data.enabled ? "Desativar inscrição automática" : "Confirmar e ativar"}
      </button>
    </>}
    {error && <p role="alert" className="text-sm text-hp-red">{error}</p>}
    {notice && <p role="status" className="text-sm text-emerald">{notice}</p>}
    <button type="button" className="button button--secondary" disabled={busy} onClick={() => void refresh()}>Atualizar</button>
  </section>;
}
