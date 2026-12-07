import Link from "next/link";
import { getGames } from "@/server/content";
import { getCorres } from "@/server/corres";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { pageMeta } from "@/lib/seo";
import { tiposComPagina, type TipoDeCorre } from "@/lib/corres";
import { plural } from "@/lib/corres-texto";
import { PaginaDeRecorte } from "../recorte";

export const revalidate = 600;
// Um recorte por tipo de atividade ("eventos-aleatorios"), e só com pelo menos três fichas. O resto é 404, não página vazia.
export const dynamicParams = true;
export async function generateStaticParams() {
  const out: { game: string; recorte: string }[] = [];
  for (const g of await getGames()) for (const t of tiposComPagina(await getCorres(g.slug))) out.push({ game: g.slug, recorte: t.slug });
  return out;
}

// O que cada página promete. Nada aqui afirma mecânica do jogo: só diz o que a lista reúne.
const TEXTOS: Partial<Record<TipoDeCorre, { titulo: string; texto: string; descricao: (n: string) => string }>> = {
  evento: { titulo: "Eventos aleatórios do GTA 6: onde já foram vistos", texto: "Evento aleatório não tem ponto fixo: cada ficha diz onde ele já foi visto e o que precisa. Não aparecer numa visita é esperado.", descricao: (n) => `${n} do GTA 6 com a região onde já foram vistos, o que precisa, a recompensa relatada e o selo de verificação. Sem chance inventada de aparecer.` },
  roubo: { titulo: "Roubos do GTA 6 em exploração livre: lojas e caixas", texto: "Assaltos que você faz fora das missões da história, com o que cada ficha registra de requisito e de recompensa.", descricao: (n) => `${n} do GTA 6 fora da história: onde fica cada um, o que precisa, quanto as fontes relatam e o que libera depois.` },
  encontro: { titulo: "Encontros secretos do GTA 6: quem aparece e onde", texto: "Gente e bicho que você encontra num lugar do mapa, sem aviso do jogo.", descricao: (n) => `${n} do GTA 6 que o jogo não marca: a região, o que precisa para acontecer e o que você ganha, com selo de verificação.` },
  missao: { titulo: "Missões secundárias do GTA 6: onde começam", texto: "Trabalhos com começo e fim que ficam fora da lista de objetivos da história.", descricao: (n) => `${n} do GTA 6: onde começa cada uma, o que precisa, a recompensa relatada e se dá para perder ou repetir.` },
};

type Props = PageProps<"/[game]/missoes-e-eventos/[recorte]">;

export async function generateMetadata({ params }: Props) {
  const { game, recorte } = await params;
  const t = tiposComPagina(await getCorres(game)).find((x) => x.slug === recorte);
  const txt = t && TEXTOS[t.tipo];
  if (!t || !txt) return {};
  return pageMeta({ title: txt.titulo, absoluteTitle: true, description: txt.descricao(plural(t.total, t.nome.toLowerCase(), t.plural.toLowerCase())), path: `/${game}/missoes-e-eventos/${recorte}/` });
}

export default async function CorresPorTipo({ params }: Props) {
  const { game, recorte } = await params;
  const path = `/${game}/missoes-e-eventos/${recorte}/`;
  const g = await requireGame(game, path);
  const todos = await getCorres(g.slug);
  const lista = tiposComPagina(todos);
  const info = lista.find((x) => x.slug === recorte);
  const txt = info && TEXTOS[info.tipo];
  if (!info || !txt) await notFoundOrRedirect(path);
  const t = info!;
  return <PaginaDeRecorte game={g.slug} gameNome={g.short_name} path={path} titulo={txt!.titulo} nome={t.plural} fixo={{ tipo: t.tipo }} placement="ferramenta_corres_tipo"
    texto={txt!.texto} corres={todos.filter((c) => c.tipo === t.tipo)}
    atalhos={lista.filter((x) => x.tipo !== t.tipo).map((x) => ({ href: `/${g.slug}/missoes-e-eventos/${x.slug}/`, nome: x.plural, total: x.total }))}
    extras={<section className="mt-14 max-w-3xl" aria-labelledby="h-mais">
      <h2 id="h-mais" className="text-2xl font-extrabold mb-3">Antes de avançar na história</h2>
      <ul className="flex flex-col gap-2 list-disc pl-5">
        <li><Link className="link" href={`/${g.slug}/perdiveis/`}>O que dá para perder</Link>: <span className="text-fg-muted">confira antes de fechar o capítulo.</span></li>
        <li><Link className="link" href={`/${g.slug}/missoes-secretas/`}>Missões secretas do {g.short_name}</Link>: <span className="text-fg-muted">todas as fichas da categoria.</span></li>
        <li><Link className="link" href={`/${g.slug}/dinheiro-escondido/`}>Dinheiro escondido</Link>: <span className="text-fg-muted">o que dá para pegar sem missão nenhuma.</span></li>
      </ul>
      <p className="mt-3 text-sm text-fg-subtle">O tipo é uma classificação do site, tirada do que a ficha registra: {t.porque}</p>
    </section>} />;
}
