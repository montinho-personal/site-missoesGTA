import Link from "next/link";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { ArsenalEscondido } from "@/components/ferramentas/armas-client";
import { getPublishedEntries } from "@/server/content";
import { appUrl } from "@/server/access";
import { breadcrumbLd } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import type { Arma } from "@/lib/armas";
import { EXEMPLOS_DE_ARMA, plural, resumoDoArsenal } from "@/lib/armas-texto";
import { convitesDoApp } from "@/lib/ferramentas";

/** Página de um recorte do Arsenal Escondido (tipo, região ou capítulo). O conteúdo é o do recorte; a ferramenta é a mesma. */
export async function PaginaDeRecorte({ game, gameNome, path, titulo, nome, texto, armas, fixo, atalhos, extras, placement }: {
  game: string; gameNome: string; path: string; titulo: string; nome: string; texto: string; armas: Arma[]; fixo: { regiao?: string; tipo?: string; capitulo?: number };
  atalhos: { href: string; nome: string; total: number }[]; extras?: React.ReactNode; placement: string;
}) {
  const r = resumoDoArsenal(armas);
  const ids = new Set(armas.map((a) => a.id));
  const tags = Object.fromEntries((await getPublishedEntries(game)).filter((f) => ids.has(f.id)).map((f) => [f.id, f.tags]));
  const crumbs = [{ name: "Início", href: "/" }, { name: gameNome, href: `/${game}/` }, { name: "Armas secretas", href: `/${game}/armas-secretas/` }, { name: nome }];
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: titulo, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          mainEntity: { "@type": "ItemList", numberOfItems: armas.length, itemListElement: armas.filter((a) => a.spoiler !== "historia").map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.titulo, url: abs(a.url) })) } },
      ] }} />
      <TrackView event="tool_view" params={{ tool: "armas", placement }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="target" size={16} />Armas secretas</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">{titulo}</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">{texto} São <strong className="text-fg">{plural(r.total, "lugar catalogado", "lugares catalogados")}</strong>{r.unicas > 0 ? `, ${r.unicas} com arma única` : ""}{r.perdiveis > 0 ? `, ${r.perdiveis} que dá para perder` : ""}.</p>
        <p className="mt-2 text-sm text-fg-subtle">Não é a lista de todas as armas do jogo: é o que já apuramos, com fonte.{r.atualizado && <> Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>.</>} Guia não oficial, sem ligação com a Rockstar Games.</p>
      </header>
      <ArsenalEscondido armas={armas} tags={tags} game={game} exemplos={EXEMPLOS_DE_ARMA.slice(0, 3)} appBase={(await appUrl()).replace(/\/$/, "")} fixo={fixo} />
      {extras}
      {atalhos.length > 0 && (
        <section className="mt-14" aria-labelledby="h-outros">
          <h2 id="h-outros" className="text-2xl font-extrabold mb-4">Outros recortes</h2>
          <ul className="flex flex-wrap gap-2.5">{atalhos.map((x) => <li key={x.href}><Link className="chip" href={x.href}>{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}</ul>
          <p className="mt-5"><Link className="link" href={`/${game}/armas-secretas/`}>Ver todas as armas secretas</Link></p>
        </section>
      )}
      <div className="mt-14"><AppCta cta={convitesDoApp.armas} placement={placement} video={false} /></div>
      <div className="mt-8"><SeguirCanal placement={placement} /></div>
    </div>
  );
}
