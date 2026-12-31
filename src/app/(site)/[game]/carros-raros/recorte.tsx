import Link from "next/link";
import { QualENaVidaReal } from "@/components/CarroReal";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { RadarDeVeiculos } from "@/components/ferramentas/veiculos-client";
import { getAtividades } from "@/server/dinheiro";
import { appUrl } from "@/server/access";
import { breadcrumbLd } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import type { Veiculo } from "@/lib/veiculos";
import { EXEMPLOS_DE_VEICULO, plural, resumoDosVeiculos } from "@/lib/veiculos-texto";
import { convitesDoApp } from "@/lib/ferramentas";

/** Página de um recorte do radar (grupo ou região). O conteúdo é o do recorte; a ferramenta é a mesma. */
export async function PaginaDeRecorte({ game, gameNome, path, titulo, nome, texto, veiculos, regiaoFixa, atalhos, extras, placement }: {
  game: string; gameNome: string; path: string; titulo: string; nome: string; texto: string; veiculos: Veiculo[]; regiaoFixa?: string;
  atalhos: { href: string; nome: string; total: number }[]; extras?: React.ReactNode; placement: string;
}) {
  const r = resumoDosVeiculos(veiculos);
  const somaveis = (await getAtividades(game)).map((a) => a.id);
  const crumbs = [{ name: "Início", href: "/" }, { name: gameNome, href: `/${game}/` }, { name: "Carros raros", href: `/${game}/carros-raros/` }, { name: nome }];
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: titulo, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          mainEntity: { "@type": "ItemList", numberOfItems: veiculos.length, itemListElement: veiculos.map((v, i) => ({ "@type": "ListItem", position: i + 1, name: v.nome, url: abs(v.url) })) } },
      ] }} />
      <TrackView event="tool_view" params={{ tool: "veiculos", placement }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="car" size={16} />Carros raros</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">{titulo}</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">{texto} São <strong className="text-fg">{plural(r.total, "veículo", "veículos")}</strong> no arquivo{r.unicos > 0 ? `, ${r.unicos === 1 ? "um deles registrado como único" : `${r.unicos} deles registrados como únicos`}` : ""}{r.comVenda > 0 ? `, ${r.comVenda} com valor de venda relatado` : ""}.</p>
        {r.atualizado && <p className="mt-2 text-sm text-fg-subtle">Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>. Guia não oficial, sem ligação com a Rockstar Games.</p>}
      </header>
      <RadarDeVeiculos veiculos={veiculos} game={game} exemplos={EXEMPLOS_DE_VEICULO.slice(0, 3)} appBase={(await appUrl()).replace(/\/$/, "")} somaveis={somaveis} fixo={{ regiao: regiaoFixa }} />
      {veiculos.some((v) => v.venda) && <p className="mt-6 max-w-3xl text-fg-muted">Vai vender alguma dessas? <Link className="link" href={`/${game}/calculadora-de-venda-de-carros/`}>Veja na calculadora de venda quanto sobra no bolso</Link>, já descontando conserto e registro.</p>}
      <div className="mt-10"><QualENaVidaReal game={game} placement="carros_raros_recorte" /></div>
      {extras}
      {atalhos.length > 0 && (
        <section className="mt-14" aria-labelledby="h-outros">
          <h2 id="h-outros" className="text-2xl font-extrabold mb-4">Outros recortes do radar</h2>
          <ul className="flex flex-wrap gap-2.5">{atalhos.map((x) => <li key={x.href}><Link className="chip" href={x.href}>{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}</ul>
          <p className="mt-5"><Link className="link" href={`/${game}/carros-raros/`}>Ver todos os carros raros</Link></p>
        </section>
      )}
      <div className="mt-14"><AppCta cta={convitesDoApp.veiculos} placement={placement} video={false} /></div>
      <div className="mt-8"><SeguirCanal placement={placement} /></div>
    </div>
  );
}
