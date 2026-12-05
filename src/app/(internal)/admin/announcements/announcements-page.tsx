"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AdminWorkspace from "@/components/AdminWorkspace";
import EventImageUploadField from "../events/event-image-upload-field";
import { useAuth } from "@/contexts/AuthContext";
import { isAdminAccessToken } from "@/lib/api/auth";
import {
  ANNOUNCEMENT_MESSAGE_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  announcementImageUrl,
  announcementState,
  createAdminAnnouncement,
  listAdminAnnouncements,
  publishAdminAnnouncement,
  uploadAdminAnnouncementImage,
  withdrawAdminAnnouncement,
  type AdminAnnouncement,
  type AnnouncementState,
} from "@/lib/api/admin-announcements";

const stateLabel: Record<AnnouncementState, string> = {
  draft: "Rascunho",
  live: "No ar",
  withdrawn: "Desativado",
};

const stateTone: Record<AnnouncementState, string> = {
  draft: "border-gold-dim/45 text-gold-muted",
  live: "border-emerald/50 text-emerald",
  withdrawn: "border-hp-red/40 text-text-secondary",
};

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

/** The same card the player sees after login, so the admin reviews the real shape. */
function AnnouncementPreview({ titulo, mensagem, imagem }: { titulo: string; mensagem: string; imagem?: string }) {
  return (
    <div className="rounded-xl border border-gold/50 bg-[#120e0b] p-5 shadow-[0_18px_40px_rgba(0,0,0,.55)]">
      <p className="text-[10px] uppercase tracking-[.24em] text-fiery-orange">Comunicado</p>
      <h3 className="mt-2 break-words font-display text-lg text-gold-bright">{titulo || "Título do comunicado"}</h3>
      {imagem && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imagem} alt="" className="mt-3 max-h-56 w-full rounded-lg object-contain" />
      )}
      <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-text-secondary">
        {mensagem || "A mensagem aparece aqui, do jeito que o jogador vai ler."}
      </p>
      <div className="mt-5 flex justify-end">
        <span className="button button--primary pointer-events-none">Entendi</span>
      </div>
    </div>
  );
}

export default function AdminAnnouncementsPage() {
  const router = useRouter();
  const { token, status } = useAuth();
  const isAdmin = useMemo(() => isAdminAccessToken(token), [token]);

  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [titulo, setTitulo] = useState("");
  const [mensagem, setMensagem] = useState("");
  // Optional picture (owner, 2026-12-05): its absolute URL once uploaded.
  const [imagem, setImagem] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    if (status === "authenticated" && !isAdmin) router.replace("/dashboard");
  }, [status, isAdmin, router]);

  const reload = useCallback(async () => {
    if (!token) return;
    setItems(await listAdminAnnouncements(token));
  }, [token]);

  useEffect(() => {
    if (!token || !isAdmin) return;
    let alive = true;
    void listAdminAnnouncements(token).then((list) => {
      if (alive) setItems(list);
    }).catch(() => {
      if (alive) setError("Não foi possível consultar os comunicados. Tente novamente em instantes.");
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [token, isAdmin]);

  if (status === "loading" || !token || !isAdmin) {
    return <main className="min-h-screen bg-void" />;
  }

  const canSave = titulo.trim().length > 0 && mensagem.trim().length > 0 && busy === null && !uploading;
  const live = items.find((item) => item.ativo);

  const run = async (key: string, action: () => Promise<void>, done: string) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(done);
      await reload();
    } catch {
      setError("A API recusou a operação. Confira os dados e tente novamente.");
    } finally {
      setBusy(null);
    }
  };

  const saveDraft = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSave) return;
    void run("create", async () => {
      await createAdminAnnouncement(token, { titulo, mensagem, imagemUrl: imagem || null });
      setTitulo("");
      setMensagem("");
      setImagem("");
    }, "Rascunho salvo. Ele só aparece para os jogadores depois de publicado.");
  };

  const publish = (item: AdminAnnouncement) => {
    const again = item.publicadoEmUtc !== null;
    const confirmed = window.confirm(
      `PUBLICAR COMUNICADO\n\n${item.titulo}\n\n` +
        (again
          ? "Este comunicado volta ao ar. Quem já leu não verá de novo."
          : "Todos os jogadores, inclusive os que entrarem depois, verão este aviso uma vez ao abrir o app.") +
        "\n\nO texto não pode ser editado depois. Continuar?",
    );
    if (!confirmed) return;
    void run(item.id, () => publishAdminAnnouncement(token, item.id), `"${item.titulo}" está no ar.`);
  };

  const withdraw = (item: AdminAnnouncement) => {
    if (!window.confirm(`DESATIVAR COMUNICADO\n\n${item.titulo}\n\nJogadores que ainda não leram deixam de recebê-lo. Continuar?`)) return;
    void run(item.id, () => withdrawAdminAnnouncement(token, item.id), `"${item.titulo}" foi desativado.`);
  };

  return (
    <AdminWorkspace active="announcements">
      <div className="grid min-w-0 gap-6">
        <section className="app-panel rpg-card rounded-xl p-5 sm:p-7" aria-labelledby="announcement-new-title">
          <p className="text-xs uppercase tracking-[0.20em] text-fiery-orange">Comunicados</p>
          <h2 id="announcement-new-title" className="mt-2 font-display text-xl text-gold-bright">Novo comunicado</h2>
          <p className="mt-2 max-w-2xl text-sm text-text-secondary">
            O comunicado publicado aparece numa janela no app, logo depois do login, uma única vez para cada jogador.
            Salve como rascunho, confira a prévia e publique quando estiver pronto.
          </p>

          <div className="mt-5 grid gap-6 border-t border-gold-dim/20 pt-5 lg:grid-cols-2">
            <form onSubmit={saveDraft} className="grid content-start gap-4">
              <label className="grid gap-2 text-xs text-gold-muted">
                Título
                <input className="myth-input" value={titulo} maxLength={ANNOUNCEMENT_TITLE_MAX} required
                  onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Nova temporada de eventos" />
                <span className="text-right text-[11px] text-text-muted">{titulo.length}/{ANNOUNCEMENT_TITLE_MAX}</span>
              </label>
              <label className="grid gap-2 text-xs text-gold-muted">
                Mensagem
                <textarea className="myth-input min-h-40" value={mensagem} maxLength={ANNOUNCEMENT_MESSAGE_MAX} required
                  onChange={(e) => setMensagem(e.target.value)} />
                <span className="text-right text-[11px] text-text-muted">{mensagem.length}/{ANNOUNCEMENT_MESSAGE_MAX}</span>
              </label>
              <EventImageUploadField
                accessToken={token}
                kind="banner"
                upload={uploadAdminAnnouncementImage}
                label="Imagem (opcional)"
                emptyHint="Sem imagem: o comunicado aparece só com o texto."
                value={imagem}
                onChange={setImagem}
                onUploadingChange={setUploading}
              />
              <button type="submit" className="button button--primary" disabled={!canSave}>
                {busy === "create" ? "Salvando..." : "Salvar rascunho"}
              </button>
              <p className="text-xs text-text-muted">
                O texto não pode ser editado depois de salvo. Para corrigir, crie outro comunicado e desative o antigo.
              </p>
            </form>
            <div className="grid content-start gap-2">
              <p className="text-xs text-gold-muted">Prévia (como o jogador vê)</p>
              <AnnouncementPreview titulo={titulo.trim()} mensagem={mensagem.trim()} imagem={imagem || undefined} />
            </div>
          </div>

          {error && <p role="alert" className="mt-4 border border-hp-red/40 p-3 text-sm">{error}</p>}
          {notice && <p role="status" className="mt-4 border border-emerald/30 p-3 text-sm">{notice}</p>}
        </section>

        <section className="app-panel rpg-card rounded-xl p-5 sm:p-7" aria-labelledby="announcement-list-title">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="announcement-list-title" className="font-display text-xl text-gold-bright">Histórico</h2>
            <p className="text-xs text-text-muted">
              {live ? `No ar agora: ${live.titulo}` : "Nenhum comunicado no ar."} · últimos 100
            </p>
          </div>

          {loading ? (
            <p className="mt-5 text-sm text-text-secondary">Consultando comunicados...</p>
          ) : items.length === 0 ? (
            <p className="mt-5 text-sm text-text-secondary">Nenhum comunicado criado ainda.</p>
          ) : (
            <ul className="mt-5 grid gap-3">
              {items.map((item) => {
                const state = announcementState(item);
                return (
                  <li key={item.id} className="rounded-lg border border-gold-dim/30 bg-[#110d0b] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${stateTone[state]}`}>
                            {stateLabel[state]}
                          </span>
                          <h3 className="break-words font-display text-base text-gold-bright">{item.titulo}</h3>
                        </div>
                        {item.imagemUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={announcementImageUrl(item.imagemUrl)} alt=""
                            className="mt-2 max-h-28 rounded-md object-contain" />
                        )}
                        <p className="mt-2 line-clamp-3 whitespace-pre-line break-words text-sm text-text-secondary">{item.mensagem}</p>
                        <p className="mt-2 text-[11px] text-text-muted">
                          Criado {formatDate(item.criadoEmUtc)} · Publicado {formatDate(item.publicadoEmUtc)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        {item.ativo ? (
                          <button type="button" className="button button--secondary" disabled={busy !== null}
                            onClick={() => withdraw(item)}>
                            {busy === item.id ? "Desativando..." : "Desativar"}
                          </button>
                        ) : (
                          <button type="button" className="button button--primary" disabled={busy !== null}
                            onClick={() => publish(item)}>
                            {busy === item.id ? "Publicando..." : state === "draft" ? "Publicar" : "Reativar"}
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AdminWorkspace>
  );
}
