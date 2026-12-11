import Link from "next/link";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { CorreForaDoRadar } from "@/components/ferramentas/corres-client";
import { getAtividades } from "@/server/dinheiro";
import { appUrl } from "@/server/access";
import { breadcrumbLd } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import type { Corre } from "@/lib/corres";
import { plural, resumoDosCorres } from "@/lib/corres-texto";
import { convitesDoApp } from "@/lib/ferramentas";

/** Página de um recorte do Corre Fora do Radar (região ou tipo). O conteúdo é o do recorte; a ferramenta é a mesma. */
export async function PaginaDeRecorte({ game, gameNome, path, titulo, nome, texto, corres, fixo, atalhos, extras, placement }: {
  game: string; gameNome: string; path: string; titulo: string; nome: string; texto: string; corres: Corre[]; fixo: { regiao?: string; tipo?: Corre["tipo"] };
  atalhos: { href: string; nome: string; total: number }[]; extras?: React.ReactNode; placement: string;
}) {
  const r = resumoDosCorres(corres);
  const somaveis = (await getAtividades(game)).map((a) => a.id);
  const crumbs = [{ name: "Início", href: "/" }, { name: gameNome, href: `/${game}/` }, { name: "Missões e eventos", href: `/${game}/missoes-e-eventos/` }, { name: nome }];
  const publicos = corres.filter((c) => c.spoiler !== "historia");
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: titulo, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          mainEntity: { "@type": "ItemList", numberOfItems: publicos.length, itemListElement: publicos.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.titulo, url: abs(c.url) })) } },
      ] }} />
      <TrackView event="tool_view" params={{ tool: "corres", placement }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-cyan mb-3 inline-flex items-center gap-2"><Icon name="radar" size={16} />Missões e eventos</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">{titulo}</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">{texto} São <strong className="text-fg">{plural(r.total, "atividade catalogada", "atividades catalogadas")}</strong>, {r.confirmados} com selo de testado ou confirmado{r.perdiveis > 0 ? ` e ${plural(r.perdiveis, "que dá para perder", "que dá para perder")}` : ""}.</p>
        <p className="mt-2 text-sm text-fg-subtle">É o que já apuramos, não tudo o que o jogo tem.{r.atualizado && <> Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>.</>} Guia não oficial, sem ligação com a Rockstar Games.</p>
      </header>
      <CorreForaDoRadar corres={corres} game={game} exemplos={[]} appBase={(await appUrl()).replace(/\/$/, "")} somaveis={somaveis} fixo={fixo} />
      {extras}
      {atalhos.length > 0 && (
        <section className="mt-14" aria-labelledby="h-outros">
          <h2 id="h-outros" className="text-2xl font-extrabold mb-4">Outros recortes</h2>
          <ul className="flex flex-wrap gap-2.5">{atalhos.map((x) => <li key={x.href}><Link className="chip" href={x.href}>{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}</ul>
          <p className="mt-5"><Link className="link" href={`/${game}/missoes-e-eventos/`}>Ver todas as missões e eventos</Link></p>
        </section>
      )}
      <div className="mt-14"><AppCta cta={convitesDoApp.corres} placement={placement} video={false} /></div>
      <div className="mt-8"><SeguirCanal placement={placement} /></div>
    </div>
  );
}
