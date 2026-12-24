import Link from "next/link";
import { getGames, getPublishedEntries } from "@/server/content";
import { getEstatisticas } from "@/server/estatisticas";
import { getArmasVidaReal } from "@/server/vida-real";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { agrupar, fichasDaArma, montarLinhasDeArmas, pluralVR, resumoVR } from "@/lib/vida-real";
import { exemplosArmasVR, faqArmasVR } from "@/lib/vida-real-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { SeguirCanal } from "@/components/SeguirCanal";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { TradutorVidaReal, type FichaVR } from "@/components/ferramentas/vida-real-client";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/armas-da-vida-real">;

async function montar(game: string) {
  const { dados, coletadoEm, brasil } = getArmasVidaReal(game);
  const linhas = montarLinhasDeArmas(dados, getEstatisticas("armas", game).itens);
  // Fonte que é página de loja aparece só pelo nome: o endereço fica no arquivo de dados e não vai para a tela.
  for (const l of linhas) l.fontes = l.fontes.map((f) => (f.semLink ? { nome: f.nome, url: `sem-link:${f.nome}`, semLink: true } : f));
  // "Onde achar": só ficha publicada, não desmentida, que cita uma versão da arma pelo nome inteiro no título ou na recompensa.
  const publicadas = (await getPublishedEntries(game)).filter((e) => e.verification_status !== "desmentido" && e.kind !== "guia");
  const textos = publicadas.map((e) => ({ id: e.id, texto: `${e.title} ${e.reward ?? ""}` }));
  const porId = new Map(publicadas.map((e) => [e.id, e]));
  const fichas: Record<string, FichaVR> = {};
  for (const l of linhas) {
    l.fichas = fichasDaArma(l.versoes ?? [], textos);
    for (const id of l.fichas) { const e = porId.get(id)!; fichas[id] = { url: `/${e.game_slug}/${e.category_slug}/${e.slug}/`, titulo: e.title }; }
  }
  const grupos = agrupar(dados, linhas);
  return { grupos, fichas, coletadoEm, brasil, r: resumoVR(grupos) };
}

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const { grupos, r } = await montar(g.slug);
  const ex = exemplosArmasVR(grupos, 4);
  return pageMeta({ title: `Armas do ${g.short_name} na vida real: qual é o nome de cada uma no jogo`, absoluteTitle: true,
    description: `Procure pela arma de verdade${ex.length ? ` (${ex.join(", ")})` : ""} e veja o nome dela no ${g.short_name}, as versões e as notas. ${pluralVR(r.modelos, "modelo", "modelos")}, cada um conferido em duas fontes escritas.`,
    path: `/${g.slug}/armas-da-vida-real/`, noindex: r.modelos === 0 });
}

export default async function ArmasDaVidaReal({ params }: Props) {
  const { game } = await params;
  const g = await requireGame(game, `/${game}/armas-da-vida-real/`);
  const { grupos, fichas, coletadoEm, brasil, r } = await montar(g.slug);
  const path = `/${g.slug}/armas-da-vida-real/`;
  const jogo = g.short_name;
  const faq = faqArmasVR(grupos, jogo, brasil?.texto ?? null);
  const exemplos = exemplosArmasVR(grupos);
  const crumbs = [{ name: "Início", href: "/" }, { name: jogo, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Armas da vida real" }];
  const outras = ferramentas.filter((f) => f.status === "disponivel" && ["comparar-armas", "armas", "vida-real"].includes(f.id));
  const linhas = grupos.flatMap((x) => x.linhas);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "WebApplication", name: `Armas do ${jogo} na vida real`, url: abs(path), inLanguage: "pt-BR", applicationCategory: "GameApplication", operatingSystem: "Web",
          offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" }, about: { "@type": "VideoGame", name: "Grand Theft Auto VI" } },
        { "@type": "ItemList", name: `Armas do ${jogo} e a arma de verdade que cada uma lembra`, numberOfItems: linhas.length, itemListElement: linhas.slice(0, 100).map((l, n) => ({ "@type": "ListItem", position: n + 1, name: `${l.nomeJogo} (lembra ${l.real})` })) },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "vida-real-armas", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-6 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="target" size={16} />Ferramenta · Armas</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">Armas do {jogo} na vida real: qual é o nome de cada uma no jogo</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">O {jogo} não tem{exemplos.length >= 3 ? ` ${exemplos[0]}, ${exemplos[1]} nem ${exemplos[2]}` : " arma"} com o nome de verdade: cada arma ganha um fabricante inventado. Digite a arma de verdade e veja como ela se chama no jogo, as versões que existem e as notas. São <strong className="text-fg">{pluralVR(r.modelos, "modelo", "modelos")}</strong>, cada um com as suas versões.</p>
        <p className="mt-2 text-sm text-fg-subtle">Semelhança apontada por duas fontes, não licença oficial. {coletadoEm && <>Conferido em <time dateTime={coletadoEm}>{formatDate(coletadoEm)}</time>. </>}Guia não oficial de um jogo, sem ligação com a Rockstar Games nem com fabricantes de armas.</p>
      </header>

      <TradutorVidaReal tipo="armas" game={g.slug} grupos={grupos} fichas={fichas} famosos={[]} exemplos={exemplos} />

      <section className="mt-14 max-w-3xl" aria-labelledby="h-metodo">
        <h2 id="h-metodo" className="text-2xl sm:text-3xl font-extrabold mb-3">Como a gente sabe qual arma é qual</h2>
        <p className="text-fg-muted">A Rockstar nunca diz em qual arma se inspirou. Quem aponta a semelhança é a imprensa de armas e de jogos. Por isso a regra aqui é simples:</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          <li>Um modelo só entra quando <strong className="text-fg">duas fontes escritas</strong> dizem a mesma coisa. Vídeo, fórum, rede social e wiki de fãs não contam.</li>
          <li>A página escreve <strong className="text-fg">“lembra”</strong>, nunca “é”. Alguns modelos do jogo misturam duas armas de verdade.</li>
          <li>A equivalência vale para o <strong className="text-fg">modelo</strong>. As versões (pintadas, de personagem, de facção) são a mesma arma com outra cara.</li>
          <li>O que ninguém conferiu fica de fora. Aqui, desconhecido não vira chute.</li>
        </ul>
        <p className="mt-3 text-fg-muted">Sabe de uma arma que falta ou viu um erro? <Link className="link" href="/enviar-descoberta/?tipo=correcao&assunto=arma">Avise a gente</Link>.</p>
      </section>

      {brasil && (
        <section className="mt-14 max-w-3xl" aria-labelledby="h-brasil">
          <h2 id="h-brasil" className="text-2xl sm:text-3xl font-extrabold mb-3">E a arma “Made in Brazil”?</h2>
          <p className="text-fg-muted">{brasil.texto}</p>
          <p className="mt-2 text-sm text-fg-subtle">Fontes: {brasil.fontes.map((f, i) => <span key={f.url}>{i > 0 && ", "}<a className="underline" href={f.url} rel="noopener nofollow" target="_blank">{f.nome}</a></span>)}</p>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre as armas de verdade no {jogo}</h2>
        <FaqList items={faq} />
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-depois">
        <h2 id="h-depois" className="text-2xl sm:text-3xl font-extrabold mb-3">Achou o nome? Agora vá buscar</h2>
        <ul className="flex flex-col gap-2 list-disc pl-5">
          <li><Link className="link" href={`/${g.slug}/armas-secretas/`}>Localizador de armas secretas</Link>: <span className="text-fg-muted">os lugares com arma do arquivo e o que precisa para levar.</span></li>
          <li><Link className="link" href={`/${g.slug}/comparar-armas/`}>Comparador de armas</Link>: <span className="text-fg-muted">as notas de até três armas, lado a lado.</span></li>
          <li><Link className="link" href={`/${g.slug}/carros-da-vida-real/`}>Carros da vida real</Link>: <span className="text-fg-muted">a mesma busca, para os carros.</span></li>
        </ul>
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.armas} placement="ferramenta_vida-real-armas" video={false} /></div>
      <div className="mt-8"><SeguirCanal placement="ferramenta_vida-real-armas" /></div>

      {outras.length > 0 && (
        <section className="mt-14" aria-labelledby="h-outras">
          <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_vida-real-armas_outras" /></li>)}</ul>
          <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
        </section>
      )}
    </div>
  );
}
