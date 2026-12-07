import Link from "next/link";
import { getGames } from "@/server/content";
import { getAchados } from "@/server/grana";
import { getCofres } from "@/server/cofres";
import { getVeiculos } from "@/server/veiculos";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { regioesComPagina } from "@/lib/cofres";
import { regioesComPaginaDeVeiculos } from "@/lib/veiculos";
import { regioesComPaginaDeAchados } from "@/lib/grana";
import { plural } from "@/lib/grana-texto";
import { PaginaDeRecorte } from "../../recorte";

export const revalidate = 600;
// Só existe página para região com pelo menos três achados (MIN_POR_RECORTE). O resto é 404, não página vazia.
export const dynamicParams = true;
export async function generateStaticParams() {
  const out: { game: string; regiao: string }[] = [];
  for (const g of await getGames()) for (const r of regioesComPaginaDeAchados(await getAchados(g.slug))) out.push({ game: g.slug, regiao: r.slug });
  return out;
}

type Props = PageProps<"/[game]/dinheiro-escondido/regiao/[regiao]">;

export async function generateMetadata({ params }: Props) {
  const { game, regiao } = await params;
  const r = regioesComPaginaDeAchados(await getAchados(game)).find((x) => x.slug === regiao);
  if (!r) return {};
  const longo = `Dinheiro escondido em ${r.nome} no GTA 6: onde achar`;
  return pageMeta({ title: longo.length <= 60 ? longo : `Dinheiro escondido em ${r.nome} (GTA 6)`, absoluteTitle: true,
    description: `${plural(r.total, "lugar com dinheiro, cofre ou item valioso", "lugares com dinheiro, cofres e itens valiosos")} em ${r.nome}, no GTA 6: onde fica cada um, o que precisa, quanto as fontes relatam e o que você ainda não pegou.`, path: `/${game}/dinheiro-escondido/regiao/${r.slug}/` });
}

export default async function AchadosPorRegiao({ params }: Props) {
  const { game, regiao } = await params;
  const path = `/${game}/dinheiro-escondido/regiao/${regiao}/`;
  const g = await requireGame(game, path);
  const todos = await getAchados(g.slug);
  const lista = regioesComPaginaDeAchados(todos);
  const info = lista.find((x) => x.slug === regiao);
  if (!info) await notFoundOrRedirect(path);
  const r = info!;
  const [cofres, veiculos] = await Promise.all([getCofres(g.slug), getVeiculos(g.slug)]);
  const temCofres = regioesComPagina(cofres).some((x) => x.slug === r.slug);
  const temVeiculos = regioesComPaginaDeVeiculos(veiculos).some((x) => x.slug === r.slug);
  return <PaginaDeRecorte game={g.slug} gameNome={g.short_name} path={path} titulo={`Dinheiro escondido em ${r.nome}`} nome={r.nome} fixo={{ regiao: r.slug }} placement="ferramenta_grana_regiao"
    texto={`Está em ${r.nome}? Veja o que o arquivo já registrou de dinheiro, cofre, mercadoria e item valioso por aí, e quanto ainda falta você pegar.`} achados={todos.filter((a) => a.regiao === r.slug)}
    atalhos={lista.filter((x) => x.slug !== r.slug).map((x) => ({ href: `/${g.slug}/dinheiro-escondido/regiao/${x.slug}/`, nome: x.nome, total: x.total }))}
    extras={<section className="mt-14 max-w-3xl" aria-labelledby="h-mais">
      <h2 id="h-mais" className="text-2xl font-extrabold mb-3">Já que você está em {r.nome}</h2>
      <ul className="flex flex-col gap-2 list-disc pl-5">
        {temCofres && <li><Link className="link" href={`/${g.slug}/codigos-de-cofres/regiao/${r.slug}/`}>Códigos de cofres em {r.nome}</Link>: <span className="text-fg-muted">achou o cofre? Falta só a combinação.</span></li>}
        {temVeiculos && <li><Link className="link" href={`/${g.slug}/carros-raros/regiao/${r.slug}/`}>Carros raros em {r.nome}</Link></li>}
        <li><Link className="link" href={`/${g.slug}/mapa/${r.slug}/`}>Todos os segredos de {r.nome}</Link></li>
        <li><Link className="link" href={`/${g.slug}/calculadora-de-dinheiro/`}>Calculadora de dinheiro</Link>: <span className="text-fg-muted">veja quanto estes achados adiantam a sua meta.</span></li>
      </ul>
    </section>} />;
}
