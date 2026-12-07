import { getGames } from "@/server/content";
import { getVeiculos } from "@/server/veiculos";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { filtrar, gruposComPagina } from "@/lib/veiculos";
import { plural } from "@/lib/veiculos-texto";
import { PaginaDeRecorte } from "../recorte";

export const revalidate = 600;
// Só existe página para grupo com conteúdo suficiente (MIN_POR_GRUPO). O resto é 404, não página vazia.
export const dynamicParams = true;
export async function generateStaticParams() {
  const out: { game: string; grupo: string }[] = [];
  for (const g of await getGames()) for (const x of gruposComPagina(await getVeiculos(g.slug))) out.push({ game: g.slug, grupo: x.slug });
  return out;
}

type Props = PageProps<"/[game]/carros-raros/[grupo]">;

export async function generateMetadata({ params }: Props) {
  const { game, grupo } = await params;
  const x = gruposComPagina(await getVeiculos(game)).find((y) => y.slug === grupo);
  if (!x) return {};
  return pageMeta({ title: `${x.titulo}: onde encontrar`, absoluteTitle: true, description: `${x.texto} ${plural(x.total, "veículo", "veículos")} com lugar, requisito e selo de verificação.`, path: `/${game}/carros-raros/${x.slug}/` });
}

export default async function GrupoDeVeiculos({ params }: Props) {
  const { game, grupo } = await params;
  const path = `/${game}/carros-raros/${grupo}/`;
  const g = await requireGame(game, path);
  const todos = await getVeiculos(g.slug);
  const lista = gruposComPagina(todos);
  const x = lista.find((y) => y.slug === grupo);
  if (!x) await notFoundOrRedirect(path);
  const info = x!;
  return <PaginaDeRecorte game={g.slug} gameNome={g.short_name} path={path} titulo={info.titulo} nome={info.nome} texto={info.texto} veiculos={filtrar(todos, info.filtro)} placement="ferramenta_veiculos_grupo"
    atalhos={lista.filter((y) => y.slug !== info.slug).map((y) => ({ href: `/${g.slug}/carros-raros/${y.slug}/`, nome: y.nome, total: y.total }))} />;
}
