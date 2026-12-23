import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { CartaoDeVideo } from "@/components/CartaoDeVideo";
import { PlayerDaCentral } from "@/components/PlayerDaCentral";
import { SeguirCanal } from "@/components/SeguirCanal";
import { TrackLink } from "@/components/client";
import { Icon } from "@/components/Icon";
import { getCentralDeVideos } from "@/server/central-de-videos";
import { appUrl } from "@/server/access";
import { duracaoIso, duracaoLegivel, relacionados } from "@/lib/central-de-videos";
import { breadcrumbLd, pageMeta } from "@/lib/seo";
import { abs, canal } from "@/lib/site";

export const revalidate = 600;
export async function generateStaticParams() { return (await getCentralDeVideos()).dentro.map((v) => ({ slug: v.slug })); }

type Props = PageProps<"/videos/[slug]">;
const achar = async (slug: string) => { const c = await getCentralDeVideos(); return { c, v: c.dentro.find((x) => x.slug === slug) }; };
const dataBr = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" });
const cortar = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);

export async function generateMetadata({ params }: Props) {
  const { v } = await achar((await params).slug);
  if (!v) return {};
  return pageMeta({
    title: `${v.titulo} (vídeo)`,
    description: cortar(`Vídeo de ${duracaoLegivel(v.segundos)}: ${v.pagina.resposta}`, 158),
    path: `/videos/${v.slug}/`, type: "article", published: v.publicado, modified: v.publicado,
  });
}

export default async function PaginaDoVideo({ params }: Props) {
  const { slug } = await params;
  const { c, v } = await achar(slug);
  if (!v) notFound();
  const path = `/videos/${v.slug}/`;
  const crumbs = [{ name: "Início", href: "/" }, { name: "Vídeos", href: "/videos/" }, { name: v.pagina.categoriaNome, href: `/videos/#${v.pagina.categoria}` }, { name: v.titulo }];
  const parecidos = relacionados(v, c.dentro);
  const noApp = v.pagina.appRef ? `${(await appUrl()).replace(/\/$/, "")}/s/${encodeURIComponent(v.pagina.appRef)}?utm_source=site&utm_medium=pagina-de-video&utm_campaign=${encodeURIComponent(v.pagina.appRef)}` : null;
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "VideoObject", "@id": `${abs(path)}#video`, name: v.titulo, description: v.pagina.resposta,
          thumbnailUrl: [`https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`], uploadDate: v.publicado, duration: duracaoIso(v.segundos),
          embedUrl: `https://www.youtube.com/embed/${v.videoId}`, url: abs(path), inLanguage: "pt-BR",
          publisher: { "@type": "Organization", name: canal.nome, url: canal.url } },
      ] }} />
      <Breadcrumbs items={crumbs} />
      <article className="mt-6 max-w-3xl" data-pagina-de-video>
        <h1 className="text-3xl sm:text-4xl font-black">{v.titulo}</h1>
        <p className="mt-2 text-sm text-fg-subtle">Vídeo do canal {canal.nome} · {duracaoLegivel(v.segundos)} · publicado em {dataBr(v.publicado)}</p>
        <div className="mt-5"><PlayerDaCentral videoId={v.videoId} titulo={v.titulo} slug={v.slug} /></div>
        <p className="mt-3 text-center text-sm">
          <TrackLink external href={`https://www.youtube.com/shorts/${v.videoId}`} className="link" event="cta_click" params={{ cta_key: "youtube_assistir", placement: "central_de_videos", context: v.slug }}>Ver no YouTube</TrackLink>
          {" · "}
          <TrackLink external href={canal.inscrever} className="link font-semibold" event="cta_click" params={{ cta_key: "youtube_inscrever", placement: "central_de_videos", context: v.slug }}>Inscreva-se no canal</TrackLink>
        </p>

        <section aria-labelledby="h-resumo" className="mt-8">
          <h2 id="h-resumo" className="font-display text-2xl font-bold">O que este vídeo mostra</h2>
          <p className="mt-3 text-lg">{v.pagina.resposta}</p>
          <dl className="mt-4 grid gap-x-6 gap-y-2 text-[0.97rem] sm:grid-cols-2">
            <div><dt className="label text-fg-subtle">Assunto</dt><dd><Link className="link" href={`/gta-6/${v.pagina.categoria}/`}>{v.pagina.categoriaNome}</Link></dd></div>
            {v.pagina.regiao && <div><dt className="label text-fg-subtle">Região do mapa</dt><dd>{v.pagina.regiao}</dd></div>}
          </dl>
        </section>

        <section aria-labelledby="h-guia" className="mt-8 card p-5">
          <h2 id="h-guia" className="font-display text-xl font-bold">O guia por escrito</h2>
          <p className="mt-2 text-fg-muted">O vídeo é rápido. O passo a passo, o que pode dar errado, as fontes e o selo de confiança estão no guia:</p>
          <p className="mt-3"><TrackLink href={v.pagina.url} className="btn btn-primary" event="cta_click" params={{ cta_key: "video_para_guia", placement: "central_de_videos", context: v.slug }}><Icon name="arrow" size={18} />{v.pagina.title}</TrackLink></p>
        </section>

        {noApp && (
          <section aria-labelledby="h-app" className="mt-6 card border-violet/40 p-5" data-video-app-cta>
            <h2 id="h-app" className="font-display text-xl font-bold">Curtiu essa descoberta? Tem muito mais no mapa</h2>
            <p className="mt-2 text-fg-muted">No aplicativo, este segredo aparece como pino no mapa, junto com todos os outros, e você marca o que já fez.</p>
            <p className="mt-3"><TrackLink external href={noApp} className="btn btn-app" event="cta_click" params={{ cta_key: "video_para_app", placement: "central_de_videos", context: v.slug }}><Icon name="pin" size={18} />Abrir esta missão no app</TrackLink></p>
          </section>
        )}
      </article>

      {parecidos.length > 0 && (
        <section aria-labelledby="h-parecidos" className="mt-10">
          <h2 id="h-parecidos" className="font-display text-2xl font-bold">Vídeos parecidos</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 max-w-3xl">
            {parecidos.map((o) => <CartaoDeVideo key={o.videoId} v={o} />)}
          </div>
          <p className="mt-4"><Link className="link" href="/videos/">Ver todos os vídeos</Link></p>
        </section>
      )}
      <div className="mt-10"><SeguirCanal context={v.slug} placement="central_de_videos" /></div>
    </div>
  );
}
