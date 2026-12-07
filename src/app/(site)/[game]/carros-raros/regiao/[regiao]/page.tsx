import Link from "next/link";
import { getGames } from "@/server/content";
import { getVeiculos } from "@/server/veiculos";
import { getCofres } from "@/server/cofres";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { regioesComPagina } from "@/lib/cofres";
import { regioesComPaginaDeVeiculos } from "@/lib/veiculos";
import { plural } from "@/lib/veiculos-texto";
import { PaginaDeRecorte } from "../../recorte";

export const revalidate = 600;
// Só existe página para região com conteúdo suficiente (MIN_POR_GRUPO). O resto é 404, não página vazia.
export const dynamicParams = true;
export async function generateStaticParams() {
  const out: { game: string; regiao: string }[] = [];
  for (const g of await getGames()) for (const r of regioesComPaginaDeVeiculos(await getVeiculos(g.slug))) out.push({ game: g.slug, regiao: r.slug });
  return out;
}

type Props = PageProps<"/[game]/carros-raros/regiao/[regiao]">;

export async function generateMetadata({ params }: Props) {
  const { game, regiao } = await params;
  const r = regioesComPaginaDeVeiculos(await getVeiculos(game)).find((x) => x.slug === regiao);
  if (!r) return {};
  const longo = `Carros raros em ${r.nome} no GTA 6: onde encontrar`;
  return pageMeta({ title: longo.length <= 60 ? longo : `Carros raros em ${r.nome} (GTA 6)`, absoluteTitle: true,
    description: `${plural(r.total, "veículo raro", "veículos raros")} em ${r.nome}, no GTA 6, com o lugar de cada um, o que precisa e o selo de verificação.`, path: `/${game}/carros-raros/regiao/${r.slug}/` });
}

export default async function VeiculosPorRegiao({ params }: Props) {
  const { game, regiao } = await params;
  const path = `/${game}/carros-raros/regiao/${regiao}/`;
  const g = await requireGame(game, path);
  const todos = await getVeiculos(g.slug);
  const lista = regioesComPaginaDeVeiculos(todos);
  const info = lista.find((x) => x.slug === regiao);
  if (!info) await notFoundOrRedirect(path);
  const r = info!;
  const temCofres = regioesComPagina(await getCofres(g.slug)).some((x) => x.slug === r.slug);
  return <PaginaDeRecorte game={g.slug} gameNome={g.short_name} path={path} titulo={`Carros raros em ${r.nome}`} nome={r.nome} regiaoFixa={r.slug} placement="ferramenta_veiculos_regiao"
    texto={`Está rodando por ${r.nome}? Veja as máquinas que o arquivo já registrou por aí.`} veiculos={todos.filter((v) => v.regiao === r.slug)}
    atalhos={lista.filter((x) => x.slug !== r.slug).map((x) => ({ href: `/${g.slug}/carros-raros/regiao/${x.slug}/`, nome: x.nome, total: x.total }))}
    extras={<section className="mt-14 max-w-3xl" aria-labelledby="h-mais">
      <h2 id="h-mais" className="text-2xl font-extrabold mb-3">Já que você está em {r.nome}</h2>
      <ul className="flex flex-col gap-2 list-disc pl-5">
        <li><Link className="link" href={`/${g.slug}/mapa/${r.slug}/`}>Todos os segredos de {r.nome}</Link></li>
        {temCofres && <li><Link className="link" href={`/${g.slug}/codigos-de-cofres/regiao/${r.slug}/`}>Códigos de cofres em {r.nome}</Link></li>}
      </ul>
    </section>} />;
}
