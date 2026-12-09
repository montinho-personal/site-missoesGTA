import { getGames } from "@/server/content";
import { getEstatisticas } from "@/server/estatisticas";
import { requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { resumoDoComparador } from "@/lib/comparador-texto";
import { PaginaDoComparador } from "@/components/ferramentas/comparador-pagina";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/comparar-veiculos">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const r = resumoDoComparador(getEstatisticas("veiculos", g.slug).itens);
  return pageMeta({ title: `Comparador de veículos do ${g.short_name}: qual carro é melhor?`, absoluteTitle: true, description: `Compare até três carros e motos do ${g.short_name} lado a lado: velocidade, aceleração, asfalto, fora de estrada e resistência. ${r.total} veículos, ${r.duas} com a nota conferida em duas fontes.`, path: `/${g.slug}/comparar-veiculos/`, noindex: r.total === 0 });
}

export default async function CompararVeiculos({ params }: Props) {
  const { game } = await params;
  const g = await requireGame(game, `/${game}/comparar-veiculos/`);
  const { itens, coletadoEm } = getEstatisticas("veiculos", g.slug);
  return <PaginaDoComparador tipo="veiculos" game={g.slug} jogo={g.short_name} itens={itens} coletadoEm={coletadoEm} />;
}
