import Link from "next/link";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { CofreFinder } from "@/components/ferramentas/cofres-client";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { getGames } from "@/server/content";
import { getCofres } from "@/server/cofres";
import { appUrl } from "@/server/access";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { regioesComPagina } from "@/lib/cofres";
import { EXEMPLOS_DE_BUSCA, faqDosCofres, plural, resumoDosCofres } from "@/lib/cofres-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/codigos-de-cofres">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const r = resumoDosCofres(await getCofres(g.slug));
  return pageMeta({
    title: `Códigos e senhas de cofres do ${g.short_name}: lista com busca`, absoluteTitle: true,
    description: `${plural(r.codigos, "código", "códigos")} de cofres, portas e garagens do ${g.short_name}, com busca por lugar, região ou descrição. Cada código com fonte e selo de verificação.`,
    path: `/${g.slug}/codigos-de-cofres/`, noindex: r.codigos === 0,
  });
}

export default async function CodigosDeCofres({ params }: Props) {
  const { game } = await params;
  const path = `/${game}/codigos-de-cofres/`;
  const g = await requireGame(game, path);
  const locais = await getCofres(g.slug);
  const r = resumoDosCofres(locais);
  const regioes = regioesComPagina(locais);
  const faq = faqDosCofres(locais);
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Códigos de cofres" }];
  const outras = ferramentas.filter((f) => f.id !== "cofres" && f.status === "disponivel").slice(0, 3);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: `Códigos e senhas de cofres do ${g.short_name}`, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          about: { "@type": "VideoGame", name: "Grand Theft Auto VI" },
          mainEntity: { "@type": "ItemList", numberOfItems: locais.length, itemListElement: locais.map((l, i) => ({ "@type": "ListItem", position: i + 1, name: l.titulo, url: abs(l.url) })) } },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "cofres", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="lock" size={16} />Ferramenta · Segredos e exploração</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">Códigos e senhas de cofres do {g.short_name}: ache o código e faça o corre.</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">Achou um cofre e não faz ideia da senha? Procure pela região, pelo nome do lugar ou do jeito que você descreveria para um amigo. São <strong className="text-fg">{plural(r.codigos, "código", "códigos")} em {plural(r.comCodigo, "lugar", "lugares")}</strong>, cada um com fonte e selo.</p>
        {r.atualizado && <p className="mt-2 text-sm text-fg-subtle">Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>. Guia não oficial, sem ligação com a Rockstar Games.</p>}
      </header>

      <CofreFinder locais={locais} game={g.slug} exemplos={EXEMPLOS_DE_BUSCA} appBase={(await appUrl()).replace(/\/$/, "")} />

      {regioes.length > 0 && (
        <section className="mt-14" aria-labelledby="h-regioes">
          <h2 id="h-regioes" className="text-2xl sm:text-3xl font-extrabold mb-2">Códigos por região</h2>
          <p className="text-fg-muted mb-5 max-w-2xl">Está parado num canto do mapa? Veja só o que abre por perto.</p>
          <ul className="flex flex-wrap gap-2.5">
            {regioes.map((x) => <li key={x.slug}><Link className="chip" href={`/${g.slug}/codigos-de-cofres/regiao/${x.slug}/`}><Icon name="pin" size={15} />{x.nome}<span className="opacity-60 text-xs">{x.locais}</span></Link></li>)}
          </ul>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre cofres e códigos</h2>
        <FaqList items={faq} />
        <p className="mt-4 text-sm text-fg-subtle">Como cada informação ganha o selo: <Link className="link" href="/metodologia/">veja como verificamos</Link>.</p>
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.cofres} placement="ferramenta_cofres" video={false} /></div>

      <section className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_cofres_outras" /></li>)}</ul>
        <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
      </section>
    </div>
  );
}
