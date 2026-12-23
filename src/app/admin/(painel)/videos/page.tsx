import Link from "next/link";
import { q } from "@/server/db";
import { updateTipVideo } from "@/server/admin-actions";
import { AddTipVideoForm } from "@/components/AdminTipForm";
import { TIP_THEMES, platformName, thumbUrl, type Platform } from "@/lib/video-url";
import type { TipVideo } from "@/server/tips";
import { getCentralDeVideos } from "@/server/central-de-videos";
import { MOTIVOS } from "@/lib/central-de-videos";

export const metadata = { title: "Vídeos de dica" };
const LABEL = { rascunho: "Para revisar", aprovado: "No ar", rejeitado: "Recusados" } as const;

export default async function TipVideos({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const st = (sp.status && sp.status in LABEL ? sp.status : "rascunho") as keyof typeof LABEL;
  const [rows, dicas, counts] = await Promise.all([
    q<TipVideo>(`select * from tip_videos where status = $1 order by theme nulls last, sort, id desc`, [st]),
    q<{ id: string; title: string; workflow_status: string }>(`select id, title, workflow_status from entries where category_id = 'gta6-dicas' order by title`),
    q<{ status: string; n: number }>(`select status, count(*)::int as n from tip_videos group by status`),
  ]);
  const n = Object.fromEntries(counts.map((c) => [c.status, c.n]));
  const central = await getCentralDeVideos();
  const foraDoCanal = central.fora.filter((f) => f.motivo !== "nao-e-do-canal");
  const dicaName = new Map(dicas.map((d) => [d.id, d]));
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-black">Vídeos de dica (Treino de Leonida)</h1>
        <p className="mt-2 text-fg-muted max-w-3xl">Vídeos de terceiros, sempre com crédito: o site só incorpora o player, nunca copia o vídeo. Nada aparece no site antes de você aprovar. Para aprovar, ligue o vídeo a uma dica (a página do site onde ele aparece). A dica em si se escreve em <Link className="link" href="/admin/entradas/">Descobertas e guias</Link>, na categoria Dicas, com a etiqueta <code>tema:mira</code> (ou comandos, assaltos, dinheiro, direcao, combate).</p>
      </div>
      <section className="card p-5" aria-labelledby="h-central" data-admin-central>
        <h2 id="h-central" className="font-display text-xl font-bold">Central de vídeos do site</h2>
        <p className="mt-2 text-fg-muted max-w-3xl">Vídeo do nosso canal, aprovado, ligado a uma página publicada e com a data do YouTube ganha página própria em <a className="link" href="/videos/" target="_blank">/videos/</a> e entra no <a className="link" href="/video-sitemap.xml" target="_blank">sitemap de vídeos</a> sozinho.</p>
        <ul className="mt-3 grid gap-1 text-[0.97rem]">
          <li><strong>{central.dentro.length}</strong> com página publicada e no sitemap de vídeos.</li>
          <li><strong>{foraDoCanal.length}</strong> do nosso canal fora da central.</li>
          <li>Indexação no Google: <strong>desconhecida</strong>. Estar no sitemap não quer dizer estar no Google; isso só aparece no Search Console, em “Indexação de vídeos”.</li>
        </ul>
        {foraDoCanal.length > 0 && (
          <details className="mt-3"><summary className="cursor-pointer link">Ver os que ficaram de fora e o motivo</summary>
            <ul className="mt-2 grid gap-1 text-sm">{foraDoCanal.map((f, i) => <li key={`${f.video.video_id}-${i}`}>{f.video.title} · <span className="text-fg-muted">{MOTIVOS[f.motivo]}</span></li>)}</ul>
          </details>
        )}
        <details className="mt-3"><summary className="cursor-pointer link">Ver as {central.dentro.length} páginas de vídeo</summary>
          <ul className="mt-2 grid gap-1 text-sm">{central.dentro.map((v) => <li key={v.videoId}><a className="link" href={`/videos/${v.slug}/`} target="_blank">{v.titulo}</a> · <span className="text-fg-muted">guia: {v.pagina.title}</span></li>)}</ul>
        </details>
      </section>
      <AddTipVideoForm dicas={dicas.map((d) => ({ id: d.id, title: `${d.title}${d.workflow_status === "publicado" ? "" : " (rascunho)"}` }))} />
      {sp.erro === "sem-dica" && <p role="alert" className="card border-red/60 p-4 text-red">Para aprovar, escolha a dica onde o vídeo vai aparecer.</p>}
      <nav className="flex flex-wrap gap-2">{Object.entries(LABEL).map(([k, v]) => <a key={k} href={`/admin/videos/?status=${k}`} className="chip" aria-current={st === k ? "page" : undefined}>{v} ({n[k] ?? 0})</a>)}</nav>
      <ul className="grid gap-4 lg:grid-cols-2">
        {rows.length === 0 && <li className="card p-5 text-fg-muted">Nada aqui.</li>}
        {rows.map((v) => {
          const th = thumbUrl({ platform: v.platform as Platform, id: v.video_id });
          return (
            <li key={v.id} id={`v${v.id}`} className="card p-4 flex gap-4">
              <a href={v.url} target="_blank" rel="noopener noreferrer" className="shrink-0 w-28 aspect-[9/16] rounded-lg overflow-hidden border border-ink-600 bg-ink-900 grid place-items-center text-sm text-fg-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {th ? <img src={th} alt="" className="size-full object-cover" loading="lazy" /> : platformName[v.platform as Platform]}
              </a>
              <form action={updateTipVideo} className="grow grid gap-2 text-sm">
                <input type="hidden" name="id" value={v.id} />
                <p className="label text-cyan">{platformName[v.platform as Platform]} · <a className="link" href={v.url} target="_blank" rel="noopener noreferrer">abrir o vídeo</a>{v.entry_id && dicaName.get(v.entry_id) ? ` · ${dicaName.get(v.entry_id)!.title}` : ""}</p>
                <input name="title" defaultValue={v.title} className="field" aria-label="Título" />
                <input name="creator_name" defaultValue={v.creator_name} className="field" aria-label="Criador" />
                {v.note && <p className="text-fg-muted">{v.note}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <select name="theme" defaultValue={v.theme ?? ""} className="field" aria-label="Tema"><option value="">Sem tema</option>{TIP_THEMES.map((t) => <option key={t.key} value={t.key}>{t.short}</option>)}</select>
                  <input name="sort" type="number" min={0} max={999} defaultValue={v.sort} className="field" aria-label="Ordem" />
                </div>
                <select name="entry_id" defaultValue={v.entry_id ?? ""} className="field" aria-label="Dica"><option value="">Sem dica</option>{dicas.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</select>
                <div className="flex flex-wrap gap-2 mt-1">
                  {v.status !== "aprovado" && <button name="acao" value="aprovado" className="btn btn-primary btn-sm">Aprovar e publicar</button>}
                  <button name="acao" value="salvar" className="btn btn-ghost btn-sm">Salvar</button>
                  {v.status === "aprovado" && <button name="acao" value="rascunho" className="btn btn-ghost btn-sm">Tirar do ar</button>}
                  {v.status !== "rejeitado" && <button name="acao" value="rejeitado" className="btn btn-ghost btn-sm">Recusar</button>}
                  <button name="acao" value="apagar" className="btn btn-ghost btn-sm text-red">Apagar</button>
                </div>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
