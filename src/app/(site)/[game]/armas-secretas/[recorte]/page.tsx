import Link from "next/link";
import { getGames } from "@/server/content";
import { getArsenal } from "@/server/armas";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { doCapitulo, MIN_POR_RECORTE, tiposComPagina, type Arma } from "@/lib/armas";
import { plural } from "@/lib/armas-texto";
import { PaginaDeRecorte } from "../recorte";

export const revalidate = 600;
// Um recorte por tipo de arma ("pistolas") e um para o começo do jogo ("capitulo-1"), só com pelo menos três lugares. O resto é 404.
export const dynamicParams = true;

type Recorte = { slug: string; nome: string; total: number; titulo: string; descricao: string; texto: string; armas: Arma[]; fixo: { tipo?: string; capitulo?: number } };
function recortes(as: Arma[]): Recorte[] {
  const out: Recorte[] = tiposComPagina(as).map((t) => ({
    slug: t.slug, nome: t.nome, total: t.total, fixo: { tipo: t.tipo },
    titulo: `${t.nome} secretas e únicas no GTA 6: onde achar`.replace("Pistolas e revólveres secretas", "Pistolas e revólveres secretos").replace("Fuzis secretas e únicas", "Fuzis secretos e únicos").replace("Rifles secretas e únicas", "Rifles secretos e únicos").replace("Lançadores e explosivos secretas e únicas", "Lançadores e explosivos escondidos"),
    descricao: `${plural(t.total, "lugar", "lugares")} com ${t.nome.toLowerCase()} no GTA 6: onde fica cada um, o que precisa, qual é única e o que dá para perder.`,
    texto: `Procurando ${t.nome.toLowerCase()}? Estes são os lugares em que a ficha registra pelo menos uma.`, armas: as.filter((a) => a.tipos.includes(t.tipo)),
  }));
  const c1 = doCapitulo(as, 1);
  if (c1.length >= MIN_POR_RECORTE) out.unshift({ slug: "capitulo-1", nome: "No começo (capítulo 1)", total: c1.length, fixo: { capitulo: 1 }, titulo: "Armas para pegar no começo do GTA 6 (Capítulo 1)",
    descricao: `${plural(c1.length, "lugar com arma que abre", "lugares com arma que abrem")} no Capítulo 1 do GTA 6, com o lugar, o que precisa e o que dá para perder.`,
    texto: "Começou agora? Estes são os lugares com arma que o arquivo registra como abertos desde o Capítulo 1.", armas: c1 });
  return out;
}

export async function generateStaticParams() {
  const out: { game: string; recorte: string }[] = [];
  for (const g of await getGames()) for (const r of recortes(await getArsenal(g.slug))) out.push({ game: g.slug, recorte: r.slug });
  return out;
}

type Props = PageProps<"/[game]/armas-secretas/[recorte]">;

export async function generateMetadata({ params }: Props) {
  const { game, recorte } = await params;
  const r = recortes(await getArsenal(game)).find((x) => x.slug === recorte);
  if (!r) return {};
  return pageMeta({ title: r.titulo, absoluteTitle: true, description: r.descricao, path: `/${game}/armas-secretas/${recorte}/` });
}

export default async function ArmasPorRecorte({ params }: Props) {
  const { game, recorte } = await params;
  const path = `/${game}/armas-secretas/${recorte}/`;
  const g = await requireGame(game, path);
  const lista = recortes(await getArsenal(g.slug));
  const info = lista.find((x) => x.slug === recorte);
  if (!info) await notFoundOrRedirect(path);
  const r = info!;
  return <PaginaDeRecorte game={g.slug} gameNome={g.short_name} path={path} titulo={r.titulo} nome={r.nome} texto={r.texto} armas={r.armas} fixo={r.fixo}
    placement={r.fixo.capitulo ? "ferramenta_armas_capitulo" : "ferramenta_armas_tipo"}
    atalhos={lista.filter((x) => x.slug !== r.slug).map((x) => ({ href: `/${g.slug}/armas-secretas/${x.slug}/`, nome: x.nome, total: x.total }))}
    extras={r.fixo.capitulo ? <section className="mt-14 max-w-3xl" aria-labelledby="h-mais">
      <h2 id="h-mais" className="text-2xl font-extrabold mb-3">Antes de avançar na história</h2>
      <ul className="flex flex-col gap-2 list-disc pl-5">
        <li><Link className="link" href={`/${g.slug}/perdiveis/`}>O que dá para perder</Link>: <span className="text-fg-muted">confira antes de fechar o capítulo.</span></li>
        <li><Link className="link" href={`/${g.slug}/dinheiro-escondido/capitulo-1/`}>Dinheiro escondido no Capítulo 1</Link>: <span className="text-fg-muted">aproveite a viagem.</span></li>
      </ul>
      <p className="mt-3 text-sm text-fg-subtle">Lugar sem capítulo registrado na ficha não entra neste recorte: a ficha não diz se há requisito.</p>
    </section> : undefined} />;
}
