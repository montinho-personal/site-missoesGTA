import Link from "next/link";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { FaroDeGrana } from "@/components/ferramentas/grana-client";
import { getAtividades } from "@/server/dinheiro";
import { appUrl } from "@/server/access";
import { breadcrumbLd } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { fmtDinheiro } from "@/lib/dinheiro";
import type { Achado } from "@/lib/grana";
import { EXEMPLOS_DE_ACHADO, plural, resumoDosAchados } from "@/lib/grana-texto";
import { convitesDoApp } from "@/lib/ferramentas";

/** Página de um recorte do Faro de Grana (região ou capítulo). O conteúdo é o do recorte; a ferramenta é a mesma. */
export async function PaginaDeRecorte({ game, gameNome, path, titulo, nome, texto, achados, fixo, atalhos, extras, placement }: {
  game: string; gameNome: string; path: string; titulo: string; nome: string; texto: string; achados: Achado[]; fixo: { regiao?: string; capitulo?: number };
  atalhos: { href: string; nome: string; total: number }[]; extras?: React.ReactNode; placement: string;
}) {
  const r = resumoDosAchados(achados);
  const catalogado = achados.reduce((s, a) => s + (a.valor ?? 0), 0);
  const somaveis = (await getAtividades(game)).map((a) => a.id);
  const crumbs = [{ name: "Início", href: "/" }, { name: gameNome, href: `/${game}/` }, { name: "Dinheiro escondido", href: `/${game}/dinheiro-escondido/` }, { name: nome }];
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: titulo, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          mainEntity: { "@type": "ItemList", numberOfItems: achados.length, itemListElement: achados.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.titulo, url: abs(a.url) })) } },
      ] }} />
      <TrackView event="tool_view" params={{ tool: "grana", placement }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="cash" size={16} />Dinheiro escondido</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">{titulo}</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">{texto} São <strong className="text-fg">{plural(r.total, "achado catalogado", "achados catalogados")}</strong>{r.comValor > 0 ? <>: {r.comValor} com valor relatado, que somam <strong className="text-gold">até {fmtDinheiro(catalogado)}</strong>{r.semValor > 0 ? `, e ${r.semValor} com valor que nenhuma fonte informa` : ""}</> : ", todos com valor que nenhuma fonte informa"}.</p>
        <p className="mt-2 text-sm text-fg-subtle">A soma é dos tetos relatados nas fichas, não todo o dinheiro do jogo.{r.atualizado && <> Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>.</>} Guia não oficial, sem ligação com a Rockstar Games.</p>
      </header>
      <FaroDeGrana achados={achados} game={game} exemplos={EXEMPLOS_DE_ACHADO.slice(0, 3)} appBase={(await appUrl()).replace(/\/$/, "")} somaveis={somaveis} fixo={fixo} />
      {extras}
      {atalhos.length > 0 && (
        <section className="mt-14" aria-labelledby="h-outros">
          <h2 id="h-outros" className="text-2xl font-extrabold mb-4">Outros recortes</h2>
          <ul className="flex flex-wrap gap-2.5">{atalhos.map((x) => <li key={x.href}><Link className="chip" href={x.href}>{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}</ul>
          <p className="mt-5"><Link className="link" href={`/${game}/dinheiro-escondido/`}>Ver todo o dinheiro escondido</Link></p>
        </section>
      )}
      <div className="mt-14"><AppCta cta={convitesDoApp.grana} placement={placement} video={false} /></div>
      <div className="mt-8"><SeguirCanal placement={placement} /></div>
    </div>
  );
}
