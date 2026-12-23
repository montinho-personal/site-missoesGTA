import Link from "next/link";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { SeguirCanal } from "@/components/SeguirCanal";
import { getCentralDeVideos } from "@/server/central-de-videos";
import { CartaoDeVideo } from "@/components/CartaoDeVideo";
import { agruparPorCategoria } from "@/lib/central-de-videos";
import { breadcrumbLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";

export const revalidate = 600;

export async function generateMetadata() {
  return pageMeta({
    title: "Vídeos de GTA 6: missões secretas, carros e segredos em 1 minuto",
    description: "Os vídeos curtos do canal Missões Secretas GTA, organizados por assunto: missões secretas, dinheiro, carros, armas e easter eggs do GTA 6. Cada vídeo tem o guia por escrito ao lado.",
    path: "/videos/",
  });
}

export default async function CentralDeVideos() {
  const { dentro, ordem } = await getCentralDeVideos();
  const grupos = agruparPorCategoria(dentro, ordem);
  const crumbs = [{ name: "Início", href: "/" }, { name: "Vídeos" }];
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, "/videos/"),
        { "@type": "ItemList", name: "Vídeos de GTA 6 do canal Missões Secretas GTA", numberOfItems: dentro.length,
          itemListElement: dentro.map((v, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/videos/${v.slug}/`), name: v.titulo })) },
      ] }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-6 mb-6 max-w-3xl">
        <h1 className="text-4xl sm:text-5xl font-black">Vídeos de GTA 6</h1>
        <p className="mt-4 text-lg text-fg-muted">{dentro.length} vídeos curtos do nosso canal, cada um mostrando um segredo do jogo em cerca de 1 minuto. Escolha o assunto, assista e abra o guia por escrito quando quiser o passo a passo.</p>
      </header>
      {grupos.length > 1 && (
        <nav aria-label="Assuntos" className="mb-8 flex flex-wrap gap-2">
          {grupos.map((g) => <a key={g.slug} href={`#${g.slug}`} className="chip">{g.nome} ({g.videos.length})</a>)}
        </nav>
      )}
      {grupos.map((g) => (
        <section key={g.slug} id={g.slug} aria-labelledby={`h-${g.slug}`} className="mb-10 scroll-mt-24">
          <h2 id={`h-${g.slug}`} className="font-display text-2xl font-bold">{g.nome}</h2>
          <p className="mt-1 text-fg-muted"><Link className="link" href={`/gta-6/${g.slug}/`}>Ver todos os guias de {g.nome.toLowerCase()}</Link></p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {g.videos.map((v) => <CartaoDeVideo key={v.videoId} v={v} />)}
          </div>
        </section>
      ))}
      {dentro.length === 0 && <p className="text-fg-muted">Os vídeos do canal aparecem aqui assim que forem ligados a um guia publicado.</p>}
      <div className="mt-10"><SeguirCanal placement="central_de_videos" /></div>
    </div>
  );
}
