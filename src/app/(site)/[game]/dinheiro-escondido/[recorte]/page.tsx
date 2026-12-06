import Link from "next/link";
import { getGames } from "@/server/content";
import { getAchados } from "@/server/grana";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { capitulosComPagina } from "@/lib/grana";
import { plural } from "@/lib/grana-texto";
import { PaginaDeRecorte } from "../recorte";

export const revalidate = 600;
// Um recorte por capítulo ("capitulo-1"), e só com pelo menos três achados. O resto é 404, não página vazia.
export const dynamicParams = true;
const slugDo = (c: number) => `capitulo-${c}`;
export async function generateStaticParams() {
  const out: { game: string; recorte: string }[] = [];
  for (const g of await getGames()) for (const c of capitulosComPagina(await getAchados(g.slug))) out.push({ game: g.slug, recorte: slugDo(c.capitulo) });
  return out;
}

type Props = PageProps<"/[game]/dinheiro-escondido/[recorte]">;

export async function generateMetadata({ params }: Props) {
  const { game, recorte } = await params;
  const c = capitulosComPagina(await getAchados(game)).find((x) => slugDo(x.capitulo) === recorte);
  if (!c) return {};
  return pageMeta({ title: `Dinheiro escondido no Capítulo ${c.capitulo} do GTA 6`, absoluteTitle: true,
    description: `${plural(c.total, "lugar ou encontro", "lugares e encontros")} com dinheiro, cofre ou item valioso que abrem no Capítulo ${c.capitulo} do GTA 6, com o lugar, o que precisa e quanto as fontes relatam.`, path: `/${game}/dinheiro-escondido/${recorte}/` });
}

export default async function AchadosPorCapitulo({ params }: Props) {
  const { game, recorte } = await params;
  const path = `/${game}/dinheiro-escondido/${recorte}/`;
  const g = await requireGame(game, path);
  const todos = await getAchados(g.slug);
  const lista = capitulosComPagina(todos);
  const info = lista.find((x) => slugDo(x.capitulo) === recorte);
  if (!info) await notFoundOrRedirect(path);
  const c = info!.capitulo;
  return <PaginaDeRecorte game={g.slug} gameNome={g.short_name} path={path} titulo={`Dinheiro escondido no Capítulo ${c} do GTA 6`} nome={`Capítulo ${c}`} fixo={{ capitulo: c }} placement="ferramenta_grana_capitulo"
    texto={c === 1 ? "Começou agora e está liso? Estes são os achados que o arquivo registra como abertos desde o Capítulo 1." : `Chegou ao Capítulo ${c}? Estes são os achados que o arquivo registra como abertos a partir dele.`} achados={todos.filter((a) => a.capitulo === c)}
    atalhos={lista.filter((x) => x.capitulo !== c).map((x) => ({ href: `/${g.slug}/dinheiro-escondido/${slugDo(x.capitulo)}/`, nome: `Capítulo ${x.capitulo}`, total: x.total }))}
    extras={<section className="mt-14 max-w-3xl" aria-labelledby="h-mais">
      <h2 id="h-mais" className="text-2xl font-extrabold mb-3">Antes de avançar na história</h2>
      <ul className="flex flex-col gap-2 list-disc pl-5">
        <li><Link className="link" href={`/${g.slug}/perdiveis/`}>O que dá para perder</Link>: <span className="text-fg-muted">confira antes de fechar o capítulo.</span></li>
        <li><Link className="link" href={`/${g.slug}/calculadora-de-dinheiro/`}>Calculadora de dinheiro</Link>: <span className="text-fg-muted">veja quanto falta para a sua meta.</span></li>
        <li><Link className="link" href={`/${g.slug}/codigos-de-cofres/`}>Códigos de cofres</Link>: <span className="text-fg-muted">achou o cofre? Falta só a combinação.</span></li>
      </ul>
      <p className="mt-3 text-sm text-fg-subtle">Achado sem capítulo registrado na ficha não entra neste recorte: a ficha não diz se há requisito.</p>
    </section>} />;
}
