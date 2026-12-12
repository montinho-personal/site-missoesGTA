import Link from "next/link";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { CofreFinder } from "@/components/ferramentas/cofres-client";
import { getGames } from "@/server/content";
import { getCofres } from "@/server/cofres";
import { getAchados } from "@/server/grana";
import { regioesComPaginaDeAchados } from "@/lib/grana";
import { appUrl } from "@/server/access";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { breadcrumbLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { regioesComPagina } from "@/lib/cofres";
import { plural, resumoDosCofres } from "@/lib/cofres-texto";
import { convitesDoApp } from "@/lib/ferramentas";

export const revalidate = 600;
// Só existe página para região com conteúdo suficiente (MIN_LOCAIS_POR_REGIAO). O resto é 404, não página vazia.
export const dynamicParams = true;
export async function generateStaticParams() {
  const out: { game: string; regiao: string }[] = [];
  for (const g of await getGames()) for (const r of regioesComPagina(await getCofres(g.slug))) out.push({ game: g.slug, regiao: r.slug });
  return out;
}

type Props = PageProps<"/[game]/codigos-de-cofres/regiao/[regiao]">;

export async function generateMetadata({ params }: Props) {
  const { game, regiao } = await params;
  const todos = await getCofres(game);
  const r = regioesComPagina(todos).find((x) => x.slug === regiao);
  if (!r) return {};
  const longo = `Códigos de cofres em ${r.nome} no GTA 6`;
  return pageMeta({
    title: longo.length <= 60 ? longo : `Códigos de cofres: ${r.nome} (GTA 6)`, absoluteTitle: true,
    description: `${plural(r.locais, "lugar", "lugares")} com cofre, porta ou garagem trancada em ${r.nome}, no GTA 6${r.codigos ? `, e ${plural(r.codigos, "código", "códigos")} para abrir` : ""}. Com selo de verificação em cada um.`,
    path: `/${game}/codigos-de-cofres/regiao/${r.slug}/`,
  });
}

export default async function CodigosPorRegiao({ params }: Props) {
  const { game, regiao } = await params;
  const path = `/${game}/codigos-de-cofres/regiao/${regiao}/`;
  const g = await requireGame(game, path);
  const todos = await getCofres(g.slug);
  const info = regioesComPagina(todos).find((x) => x.slug === regiao);
  if (!info) await notFoundOrRedirect(path);
  const r = info!;
  const achadosDaRegiao = regioesComPaginaDeAchados(await getAchados(g.slug)).find((x) => x.slug === r.slug);
  const locais = todos.filter((l) => l.regiao === r.slug);
  const resumo = resumoDosCofres(locais);
  const outras = regioesComPagina(todos).filter((x) => x.slug !== r.slug);
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Códigos de cofres", href: `/${g.slug}/codigos-de-cofres/` }, { name: r.nome }];
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: `Códigos de cofres em ${r.nome}`, url: abs(path), inLanguage: "pt-BR", dateModified: resumo.atualizado ?? undefined,
          mainEntity: { "@type": "ItemList", numberOfItems: locais.length, itemListElement: locais.map((l, i) => ({ "@type": "ListItem", position: i + 1, name: l.titulo, url: abs(l.url) })) } },
      ] }} />
      <TrackView event="tool_view" params={{ tool: "cofres", placement: "ferramenta_regiao", region: r.slug }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-6 mb-6 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="lock" size={16} />Códigos de cofres · por região</p>
        <h1 className="text-[2rem] leading-[1.08] sm:text-5xl font-black">Códigos de cofres em {r.nome}</h1>
        <p className="mt-4 text-lg text-fg-muted">
          {plural(r.locais, "lugar", "lugares")} de {r.nome} com cofre, porta de teclado ou garagem trancada{resumo.codigos > 0 ? <>, e <strong className="text-fg">{plural(resumo.codigos, "código", "códigos")}</strong> para abrir</> : null}.
          {resumo.semCodigo > 0 ? ` ${plural(resumo.semCodigo, "cofre abre", "cofres abrem")} sem código: o registro diz como.` : ""} Já que você está por aí, dá para limpar a região numa viagem só.
        </p>
      </header>

      <CofreFinder locais={locais} game={g.slug} regiaoFixa={r.slug} exemplos={[]} appBase={(await appUrl()).replace(/\/$/, "")} />

      {achadosDaRegiao && <p className="mt-10 text-fg-muted">Nem todo dinheiro de {r.nome} está num cofre: <Link className="link" href={`/${g.slug}/dinheiro-escondido/regiao/${r.slug}/`}>veja os {achadosDaRegiao.total} achados de dinheiro escondido em {r.nome}</Link>.</p>}
      <p className="mt-4 text-fg-muted">
        Veja também <Link className="link" href={`/${g.slug}/mapa/${r.slug}/`}>todos os segredos de {r.nome}</Link> e <Link className="link" href={`/${g.slug}/codigos-de-cofres/`}>os códigos de todas as regiões</Link>.
      </p>
      {outras.length > 0 && (
        <nav aria-label="Outras regiões" className="mt-5">
          <ul className="flex flex-wrap gap-2.5">{outras.map((x) => <li key={x.slug}><Link className="chip" href={`/${g.slug}/codigos-de-cofres/regiao/${x.slug}/`}><Icon name="pin" size={15} />{x.nome}<span className="opacity-60 text-xs">{x.locais}</span></Link></li>)}</ul>
        </nav>
      )}
      <div className="mt-14"><AppCta cta={convitesDoApp.cofres} placement="ferramenta_cofres_regiao" context={r.slug} video={false} /></div>
      <div className="mt-8"><SeguirCanal placement="ferramenta_cofres_regiao" context={r.slug} /></div>
    </div>
  );
}
