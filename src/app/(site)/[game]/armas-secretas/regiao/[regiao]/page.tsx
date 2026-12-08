import Link from "next/link";
import { getGames } from "@/server/content";
import { getArsenal } from "@/server/armas";
import { getAchados } from "@/server/grana";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { regioesComPaginaDeArmas } from "@/lib/armas";
import { regioesComPaginaDeAchados } from "@/lib/grana";
import { plural } from "@/lib/armas-texto";
import { PaginaDeRecorte } from "../../recorte";

export const revalidate = 600;
// Só existe página para região com pelo menos três lugares (MIN_POR_RECORTE). O resto é 404, não página vazia.
export const dynamicParams = true;
export async function generateStaticParams() {
  const out: { game: string; regiao: string }[] = [];
  for (const g of await getGames()) for (const r of regioesComPaginaDeArmas(await getArsenal(g.slug))) out.push({ game: g.slug, regiao: r.slug });
  return out;
}

type Props = PageProps<"/[game]/armas-secretas/regiao/[regiao]">;

export async function generateMetadata({ params }: Props) {
  const { game, regiao } = await params;
  const r = regioesComPaginaDeArmas(await getArsenal(game)).find((x) => x.slug === regiao);
  if (!r) return {};
  const longo = `Armas secretas em ${r.nome} no GTA 6: onde achar`;
  return pageMeta({ title: longo.length <= 60 ? longo : `Armas secretas em ${r.nome} (GTA 6)`, absoluteTitle: true,
    description: `${plural(r.total, "lugar com arma", "lugares com arma")} em ${r.nome}, no GTA 6: onde fica cada um, qual é única, o que precisa e o que você ainda não pegou.`, path: `/${game}/armas-secretas/regiao/${r.slug}/` });
}

export default async function ArmasPorRegiao({ params }: Props) {
  const { game, regiao } = await params;
  const path = `/${game}/armas-secretas/regiao/${regiao}/`;
  const g = await requireGame(game, path);
  const todos = await getArsenal(g.slug);
  const lista = regioesComPaginaDeArmas(todos);
  const info = lista.find((x) => x.slug === regiao);
  if (!info) await notFoundOrRedirect(path);
  const r = info!;
  const temDinheiro = regioesComPaginaDeAchados(await getAchados(g.slug)).some((x) => x.slug === r.slug);
  return <PaginaDeRecorte game={g.slug} gameNome={g.short_name} path={path} titulo={`Armas secretas em ${r.nome}`} nome={r.nome} fixo={{ regiao: r.slug }} placement="ferramenta_armas_regiao"
    texto={`Está em ${r.nome}? Veja as armas que o arquivo já registrou por aí e o que você ainda não pegou.`} armas={todos.filter((a) => a.regiao === r.slug)}
    atalhos={lista.filter((x) => x.slug !== r.slug).map((x) => ({ href: `/${g.slug}/armas-secretas/regiao/${x.slug}/`, nome: x.nome, total: x.total }))}
    extras={<section className="mt-14 max-w-3xl" aria-labelledby="h-mais">
      <h2 id="h-mais" className="text-2xl font-extrabold mb-3">Já que você está em {r.nome}</h2>
      <ul className="flex flex-col gap-2 list-disc pl-5">
        {temDinheiro && <li><Link className="link" href={`/${g.slug}/dinheiro-escondido/regiao/${r.slug}/`}>Dinheiro escondido em {r.nome}</Link></li>}
        <li><Link className="link" href={`/${g.slug}/mapa/${r.slug}/`}>Todos os segredos de {r.nome}</Link></li>
      </ul>
    </section>} />;
}
