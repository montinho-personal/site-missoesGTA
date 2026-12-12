import { AppCta, Breadcrumbs, JsonLd } from "@/components/ui";
import { SeguirCanal } from "@/components/SeguirCanal";
import { TrackView } from "@/components/client";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { getCtas, getGames } from "@/server/content";
import { getCofres } from "@/server/cofres";
import { getVeiculos } from "@/server/veiculos";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { prateleiras, rotaDa } from "@/lib/ferramentas";
import { plural, resumoDosCofres } from "@/lib/cofres-texto";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/ferramentas">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  return pageMeta({
    title: `Ferramentas de ${g.short_name}: cofres, dinheiro, carros raros e mais`,
    description: `As ferramentas do arquivo para usar com o controle na mão: buscador de códigos de cofres do ${g.short_name}, calculadora de dinheiro, localizador de carros raros, segredos por região e a lista do que dá para perder.`,
    path: `/${g.slug}/ferramentas/`,
  });
}

export default async function Ferramentas({ params }: Props) {
  const { game } = await params;
  const path = `/${game}/ferramentas/`;
  const g = await requireGame(game, path);
  const [ctas, cofres] = await Promise.all([getCtas(), getCofres(g.slug)]);
  const r = resumoDosCofres(cofres);
  const grupos = prateleiras();
  // Número de verdade no card, quando a ferramenta tem um para mostrar.
  const destaque: Record<string, string> = r.codigos > 0 ? { cofres: `${plural(r.codigos, "código", "códigos")} em ${plural(r.comCodigo, "lugar", "lugares")}` } : {};
  const nVeiculos = (await getVeiculos(g.slug)).length;
  if (nVeiculos > 0) destaque.veiculos = `${plural(nVeiculos, "veículo catalogado", "veículos catalogados")}`;
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Ferramentas" }];
  const todas = grupos.flatMap((p) => p.itens);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: `Ferramentas de ${g.short_name}`, url: abs(path), inLanguage: "pt-BR",
          mainEntity: { "@type": "ItemList", numberOfItems: todas.length, itemListElement: todas.map((f, i) => ({ "@type": "ListItem", position: i + 1, name: f.nome, url: abs(rotaDa(f, g.slug)) })) } },
      ] }} />
      <TrackView event="tool_view" params={{ tool: "central", placement: "central" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-6 mb-10 max-w-3xl">
        <h1 className="text-4xl sm:text-5xl font-black">Ferramentas de {g.short_name}</h1>
        <p className="mt-4 text-lg text-fg-muted">Para usar com o controle numa mão e o celular na outra. Nada de textão: você chega, resolve e volta para o jogo.</p>
      </header>
      <div className="flex flex-col gap-12">
        {grupos.map((p) => (
          <section key={p.id} aria-labelledby={`h-${p.id}`}>
            <div className="deco-rule mb-4" aria-hidden="true"><i /></div>
            <h2 id={`h-${p.id}`} className="text-2xl sm:text-3xl font-extrabold">{p.nome}</h2>
            <p className="mt-1.5 text-fg-muted">{p.texto}</p>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {p.itens.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="central" destaque={destaque[f.id]} /></li>)}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-14"><AppCta cta={ctas.padrao} placement="central_ferramentas" video={false} /></div>
      <div className="mt-8"><SeguirCanal placement="central_ferramentas" /></div>
    </div>
  );
}
