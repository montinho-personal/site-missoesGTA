import { getGames } from "@/server/content";
import { getEstatisticas } from "@/server/estatisticas";
import { requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { resumoDoComparador } from "@/lib/comparador-texto";
import { PaginaDoComparador } from "@/components/ferramentas/comparador-pagina";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/comparar-armas">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const r = resumoDoComparador(getEstatisticas("armas", g.slug).itens);
  return pageMeta({ title: `Comparador de armas do ${g.short_name}: dano, precisão e alcance`, absoluteTitle: true, description: `Compare até três armas do ${g.short_name} lado a lado: dano, precisão, manejo e alcance. ${r.total} armas, ${r.duas} com a nota conferida em duas fontes.`, path: `/${g.slug}/comparar-armas/`, noindex: r.total === 0 });
}

export default async function CompararArmas({ params }: Props) {
  const { game } = await params;
  const g = await requireGame(game, `/${game}/comparar-armas/`);
  const { itens, coletadoEm } = getEstatisticas("armas", g.slug);
  return <PaginaDoComparador tipo="armas" game={g.slug} jogo={g.short_name} itens={itens} coletadoEm={coletadoEm} />;
}
